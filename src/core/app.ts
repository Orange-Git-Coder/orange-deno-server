/**
 * 应用核心模块
 * 初始化 Hono 应用，自动注册模块路由和中间件
 */

import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "../utils/logger.ts";
import { config } from "../config/index.ts";
import { dbClient } from "../database/client.ts";
import { moduleLoader } from "./module-loader.ts";
import { syncModels } from "../database/models.ts";
import { AppError } from "../utils/errors.ts";
import { rateLimiter } from "../middleware/rate-limiter.ts";
import type { Options } from "sequelize";

/** 将大小字符串（如 "10mb"）转换为字节数 */
const parseSize = (size: string): number => {
    const units: Record<string, number> = { b: 1, kb: 1024, mb: 1024 * 1024, gb: 1024 * 1024 * 1024 };
    const match = size.toLowerCase().match(/^([\d.]+)\s*(b|kb|mb|gb)$/);
    if (match) return Number(match[1]) * (units[match[2]] || 1);
    return 10 * 1024 * 1024; // 默认 10MB
};

const createApp = (): Hono => {
    logger.info("🚀 正在初始化应用...");

    const app = new Hono();

    app.use("*", cors({
        origin: config.cors.origin,
        allowMethods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
        allowHeaders: ["Content-Type", "Authorization"],
        maxAge: 86400,
    }));

    // 全局请求频率限制
    app.use("*", rateLimiter());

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
                    timestamp: new Date().toISOString(),
                },
                413 as never,
            );
        }
        await next();
    });

    app.onError((err, c) => {
        logger.error(`请求处理异常: ${err.message}`);
        if (err instanceof AppError) {
            return c.json(
                { code: err.errorCode, message: err.message, data: null, timestamp: new Date().toISOString() },
                err.statusCode as never,
            );
        }
        return c.json(
            { code: 500, message: `服务器内部错误: ${err.message}`, data: null, timestamp: new Date().toISOString() },
            500 as never,
        );
    });

    app.use("*", async (c, next) => {
        const start = Date.now();
        const { method } = c.req;
        const url = c.req.url;
        logger.info(`➡️  ${method} ${url}`);
        await next();
        const duration = Date.now() - start;
        logger.info(`⬅️  ${method} ${url} - 耗时 ${duration}ms`);
    });

    app.get("/health", async (c) => {
        let dbHealthy = false;
        if (dbClient.isConnected()) {
            try {
                await dbClient.getSequelize().authenticate();
                dbHealthy = true;
            } catch { /* ignore */ }
        }
        return c.json({
            code: 0,
            message: "服务运行正常",
            data: { status: "ok", uptime: performance.now(), database: dbHealthy ? "已连接" : "未连接" },
            timestamp: new Date().toISOString(),
        });
    });

    app.get("/db/status", (c) => {
        const status = dbClient.getStatus();
        return c.json({
            code: 0,
            message: "查询成功",
            data: { status, connected: dbClient.isConnected() },
            timestamp: new Date().toISOString(),
        });
    });

    app.notFound((c) => {
        logger.warn(`404 路由未找到: ${c.req.method} ${c.req.url}`);
        return c.json(
            { code: 404, message: "请求的资源不存在", data: null, timestamp: new Date().toISOString() },
            404 as never,
        );
    });

    logger.info("✅ 应用初始化完成");
    return app;
};

const initDatabase = async (): Promise<boolean> => {
    const dbCfg = config.database;
    if (!dbCfg.enabled) {
        logger.info("⏭️  数据库未启用，跳过连接");
        return false;
    }
    try {
        await dbClient.open({
            host: dbCfg.host,
            port: dbCfg.port,
            database: dbCfg.database,
            username: dbCfg.username,
            password: dbCfg.password,
            dialect: "mysql",
            logging: dbCfg.logging ? (sql: string) => logger.debug(`SQL: ${sql}`) : false,
            pool: { max: 10, min: 2, acquire: 30000, idle: 10000 },
        });
        logger.info("🔧 正在同步数据库表结构...");
        const sequelize = dbClient.getSequelize();
        await syncModels(sequelize);
        const isDev = config.app.env === "development";
        await sequelize.sync({ alter: isDev });
        logger.info(`✅ 数据库表结构同步完成 (模式: ${isDev ? "alter" : "create-only"})`);
        return true;
    } catch (err: unknown) {
        const details = err instanceof Error
            ? (err.message ? err.message : `${err.constructor.name}`)
            : (typeof err === "string" ? err : JSON.stringify(err));
        logger.warn(`⚠️  数据库连接失败: ${details}，应用将以无数据库模式运行`);
        return false;
    }
};

const startServer = (app: Hono): void => {
    const { port, host } = config.server;
    Deno.serve({ port, hostname: host }, app.fetch);
    logger.info(`🌐 服务器已启动: http://${host}:${port}`);
    logger.info(`📋 健康检查: http://${host}:${port}/health`);
};

export { createApp };
export const app = createApp();
export const init = async (): Promise<void> => {
    await initDatabase();
    await moduleLoader.autoRegisterRoutes(app);
    startServer(app);
};