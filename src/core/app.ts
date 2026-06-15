/**
 * 应用核心模块
 * 初始化 Hono 应用，自动注册模块路由和中间件
 */

import { Hono } from "hono";
import { logger } from "./logger.ts";
import { config } from "../config/index.ts";
import { dbClient } from "../database/client.ts";
import { moduleLoader } from "./module-loader.ts";
import type { Options } from "sequelize";

/**
 * 创建并配置 Hono 应用实例（中间件 + 基础路由）
 * 模块路由由 init() 中的 autoRegisterRoutes 异步注册
 * @returns 配置好的 Hono 应用
 */
const createApp = (): Hono => {
    logger.info("🚀 正在初始化应用...");

    const app = new Hono();

    // ============ 全局错误处理中间件 ============
    app.onError((err, c) => {
        logger.error(`请求处理异常: ${err.message}`);
        return c.json(
            {
                code: 500,
                message: `服务器内部错误: ${err.message}`,
                data: null,
                timestamp: new Date().toISOString(),
            },
            500
        );
    });

    // ============ 请求日志中间件 ============
    app.use("*", async (c, next) => {
        const start = Date.now();
        const { method } = c.req;
        const url = c.req.url;
        logger.info(`➡️  ${method} ${url}`);
        await next();
        const duration = Date.now() - start;
        logger.info(`⬅️  ${method} ${url} - 耗时 ${duration}ms`);
    });

    // ============ 健康检查路由 ============
    app.get("/health", (c) => {
        logger.debug("健康检查请求");
        return c.json({
            code: 0,
            message: "服务运行正常",
            data: {
                status: "ok",
                uptime: performance.now(),
                database: dbClient.isConnected() ? "已连接" : "未连接",
            },
            timestamp: new Date().toISOString(),
        });
    });

    // ============ 数据库状态路由 ============
    app.get("/db/status", (c) => {
        const status = dbClient.getStatus();
        logger.info(`查询数据库状态: ${status}`);
        return c.json({
            code: 0,
            message: "查询成功",
            data: {
                status,
                connected: dbClient.isConnected(),
            },
            timestamp: new Date().toISOString(),
        });
    });

    // ============ 404 处理 ============
    app.notFound((c) => {
        logger.warn(`404 路由未找到: ${c.req.method} ${c.req.url}`);
        return c.json(
            {
                code: 404,
                message: "请求的资源不存在",
                data: null,
                timestamp: new Date().toISOString(),
            },
            404
        );
    });

    logger.info("✅ 应用初始化完成");
    return app;
};

/**
 * 初始化数据库连接
 * 根据 config.database.enabled 配置决定是否连接数据库
 */
const initDatabase = async (): Promise<boolean> => {
    const dbCfg = config.database;

    // 如果配置中未启用数据库，直接跳过
    if (!dbCfg.enabled) {
        logger.info("⏭️  数据库未启用，跳过连接（config.database.enabled = false）");
        return false;
    }

    try {
        const options: Options = {
            host: dbCfg.host,
            port: dbCfg.port,
            database: dbCfg.database,
            username: dbCfg.username,
            password: dbCfg.password,
            dialect: "mysql",
            logging: dbCfg.logging ? (sql: string) => logger.debug(`SQL: ${sql}`) : false,
            pool: {
                max: 10,
                min: 2,
                acquire: 30000,
                idle: 10000,
            },
        };

        await dbClient.open(options);
        return true;
    } catch {
        logger.warn("⚠️  数据库连接失败，应用将以无数据库模式运行");
        logger.warn("提示: 可在 src/config/index.ts 中设置 database.enabled = false 来禁用数据库");
        return false;
    }
};

/**
 * 启动服务器
 */
const startServer = (app: Hono): void => {
    const { port, host } = config.server;

    Deno.serve({ port, hostname: host }, app.fetch);
    logger.info(`🌐 服务器已启动: http://${host}:${port}`);
    logger.info(`📋 健康检查: http://${host}:${port}/health`);
};

// ============ 导出 ============
export { createApp };
export const app = createApp();
export const init = async (): Promise<void> => {
    await initDatabase();
    // 自动扫描并注册所有模块路由
    await moduleLoader.autoRegisterRoutes(app);
    startServer(app);
};