/**
 * 应用核心模块
 * 初始化 Hono 应用，自动注册模块路由和中间件
 */
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "../utils/logger.ts";
import { closeLogger } from "../utils/logger.ts";
import { config } from "../config/index.ts";
import { dbClient } from "../database/client.ts";
import { closeRedis, connectRedis, isRedisAvailable } from "../database/redis.ts";
import { moduleLoader } from "./module-loader.ts";
import { syncModels } from "../database/models.ts";
import { AppError } from "../utils/errors.ts";
import { errMsg, ts } from "../utils/response.ts";
import { rateLimiter, stopRateLimitCleanup } from "../middleware/rate-limiter.ts";
import { getRequestId, securityHeaders } from "../middleware/security.ts";

/** 将大小字符串（如 "10mb"）转换为字节数 */
const parseSize = (size: string): number => {
    const units: Record<string, number> = {
        b: 1,
        kb: 1024,
        mb: 1024 * 1024,
        gb: 1024 * 1024 * 1024,
    };
    const match = size.toLowerCase().match(/^([\d.]+)\s*(b|kb|mb|gb)$/);
    if (match) return Number(match[1]) * (units[match[2]] || 1);
    return 10 * 1024 * 1024; // 默认 10MB
};

const isHealthPath = (path: string): boolean => path === "/health";

const createApp = (): Hono => {
    logger.info("🚀 正在初始化应用...");

    const app = new Hono();

    // 安全响应头 + 请求ID（最外层）
    app.use("*", securityHeaders());

    app.use(
        "*",
        cors({
            origin: config.cors.origin,
            allowMethods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
            allowHeaders: ["Content-Type", "Authorization"],
            maxAge: 86400,
        }),
    );

    // 全局请求频率限制
    app.use("*", async (c, next) => {
        if (isHealthPath(c.req.path)) {
            await next();
            return;
        }
        return await rateLimiter()(c, next);
    });

    // 请求体大小限制
    app.use("*", async (c, next) => {
        const contentLength = Number(c.req.header("Content-Length") || 0);
        const maxBytes = parseSize(config.cors.maxBodySize);
        if (contentLength > maxBytes) {
            return c.json(
                {
                    code: 413,
                    message: `请求体过大，最大允许 ${config.cors.maxBodySize}`,
                    data: null,
                    timestamp: ts(),
                },
                413 as never,
            );
        }
        await next();
    });

    // 统一错误处理
    app.onError((err, c) => {
        logger.error(`请求处理异常`, errMsg(err), {
            requestId: getRequestId(c),
            path: c.req.path,
            method: c.req.method,
        });

        if (err instanceof AppError) {
            return c.json(err.toJSON(), err.statusCode as never);
        }

        // Zod 校验错误
        if (err instanceof Error && err.name === "ZodError") {
            return c.json(
                {
                    code: 400,
                    message: `参数校验失败: ${err.message}`,
                    data: null,
                    timestamp: ts(),
                },
                400 as never,
            );
        }

        // 未知错误
        return c.json(
            {
                code: 500,
                message: config.app.debug
                    ? `服务器内部错误: ${errMsg(err)}`
                    : "服务器内部错误，请稍后重试",
                data: null,
                timestamp: ts(),
            },
            500 as never,
        );
    });

    // 请求日志
    app.use("*", async (c, next) => {
        if (isHealthPath(c.req.path)) {
            await next();
            return;
        }

        const start = Date.now();
        const { method } = c.req;
        const url = c.req.url;
        const requestId = getRequestId(c);
        await next();
        const duration = Date.now() - start;
        logger.info(`HTTP ${method} ${url}`, {
            requestId,
            status: c.res.status,
            durationMs: duration,
        });
    });

    // 增强健康检查
    app.get("/health", async (c) => {
        const mem = Deno.memoryUsage();
        const dbStatus = dbClient.getStatus();
        const dbConnected = dbClient.isConnected();
        const redisAvailable = isRedisAvailable();

        // 事件循环延迟检测
        const loopLatency = await measureEventLoopLatency();
        const loopHealthy = loopLatency < config.server.healthEventLoopThreshold;
        const overallStatus = dbConnected && loopHealthy ? "ok" : "degraded";

        const metrics = {
            status: overallStatus,
            uptime: Number((performance.now() / 1000).toFixed(2)),
            timestamp: ts(),
            database: {
                connected: dbConnected,
                latencyMs: 0,
                status: dbStatus,
            },
            redis: {
                connected: redisAvailable,
            },
            memory: {
                heapTotalMB: Number((mem.heapTotal / 1024 / 1024).toFixed(2)),
                heapUsedMB: Number((mem.heapUsed / 1024 / 1024).toFixed(2)),
                externalMB: Number((mem.external / 1024 / 1024).toFixed(2)),
                rss: Number((mem.rss / 1024 / 1024).toFixed(2)),
            },
            eventLoop: {
                latencyMs: loopLatency,
                healthy: loopHealthy,
            },
        };

        return c.json({
            code: 0,
            message: overallStatus === "ok" ? "服务运行正常" : "服务运行降级",
            data: metrics,
            timestamp: ts(),
        });
    });

    app.get("/db/status", (c) => {
        const status = dbClient.getStatus();
        return c.json({
            code: 0,
            message: "查询成功",
            data: { status, connected: dbClient.isConnected() },
            timestamp: ts(),
        });
    });

    app.notFound((c) => {
        logger.warn(`404 路由未找到: ${c.req.method} ${c.req.url}`, {
            requestId: getRequestId(c),
            status: 404,
        });
        return c.json(
            {
                code: 404,
                message: "请求的资源不存在",
                data: null,
                timestamp: ts(),
            },
            404 as never,
        );
    });

    logger.info("✅ 应用初始化完成");
    return app;
};

/** 测量事件循环延迟 */
const measureEventLoopLatency = async (): Promise<number> => {
    const start = performance.now();
    await new Promise<void>((resolve) => {
        setTimeout(resolve, 1);
    });
    const elapsed = performance.now() - start;
    return Number((elapsed - 1).toFixed(2));
};

const initDatabase = async (): Promise<boolean> => {
    const dbCfg = config.database;
    if (!dbCfg.enabled) {
        logger.info("⏭️  数据库未启用，跳过连接");
        return false;
    }
    try {
        await dbClient.open(dbCfg);

        if (dbCfg.dialect === "mongodb") {
            logger.info("🔧 正在同步 MongoDB 集合索引...");
            const { syncMongoCollections } = await import(
                "../database/mongodb/collections.ts"
            );
            const mongoDb = dbClient.getMongoDb();
            await syncMongoCollections(mongoDb);
            logger.info("✅ MongoDB 集合索引同步完成");
        } else {
            logger.info("🔧 正在同步数据库表结构...");
            const sequelize = dbClient.getSequelize();
            await syncModels(sequelize);
            const isDev = config.app.env === "development";
            await sequelize.sync({ alter: isDev });
            logger.info(
                `✅ 数据库表结构同步完成 (模式: ${isDev ? "alter" : "create-only"})`,
            );
        }
        return true;
    } catch (err: unknown) {
        logger.warn(`⚠️  数据库连接失败: ${errMsg(err)}，应用将以无数据库模式运行`);
        return false;
    }
};

/**
 * 优雅关闭：等待进行中的请求完成后再退出
 */
const gracefulShutdown = (server: Deno.HttpServer) => {
    let shuttingDown = false;

    return async (signal: string) => {
        if (shuttingDown) return;
        shuttingDown = true;
        logger.info(`🛑 收到 ${signal} 信号，正在优雅关闭...`);

        try {
            await server.shutdown();
        } catch { /* ignore */ }

        logger.info("⏳ 等待进行中的请求完成...");
        const timeouts = config.server.shutdownTimeout;
        await new Promise((resolve) => setTimeout(resolve, timeouts));

        if (dbClient.isConnected()) {
            try {
                await dbClient.close();
                logger.info("📴 数据库连接已关闭");
            } catch { /* ignore */ }
        }

        await closeRedis();
        stopRateLimitCleanup();
        closeLogger();
        logger.info("👋 应用已安全退出");
        console.log("👋 应用已安全退出");
        Deno.exit(0);
    };
};

/** 注册系统信号处理器，触发优雅关闭 */
const registerSignalHandlers = (server: Deno.HttpServer): void => {
    const shutdown = gracefulShutdown(server);
    const signals: Deno.Signal[] = ["SIGINT", "SIGTERM"];
    for (const sig of signals) {
        try {
            Deno.addSignalListener(sig, () => shutdown(sig));
        } catch { /* Windows may not support all signals */ }
    }
};

export { createApp, gracefulShutdown, initDatabase };
export const init = async (): Promise<void> => {
    await initDatabase();
    await connectRedis();

    const app = createApp();
    await moduleLoader.autoRegisterRoutes(app);

    const server = startServer(app);
    registerSignalHandlers(server);
};

export const startServer = (app: Hono): Deno.HttpServer => {
    const { port, host } = config.server;
    const server = Deno.serve({ port, hostname: host }, app.fetch);
    logger.info(`🌐 服务器已启动: http://${host}:${port}`);
    logger.info(`📋 健康检查: http://${host}:${port}/health`);
    return server;
};
