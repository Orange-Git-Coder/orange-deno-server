/**
 * 系统管理模块服务层
 * 处理系统信息查询、数据库开关等业务逻辑
 */

import { logger } from "../../core/logger.ts";
import { dbClient, DbStatus } from "../../database/client.ts";
import { config } from "../../config/index.ts";

/** 系统信息数据类型 */
export interface SystemInfo {
    appName: string;
    env: "development" | "production";
    debug: boolean;
    denoVersion: string;
    v8Version: string;
    tsVersion: string;
    memory: {
        heapTotal: string;
        heapUsed: string;
        external: string;
    };
    database: {
        status: DbStatus;
        connected: boolean;
    };
    uptime: string;
}

/** 数据库操作结果类型 */
export interface DbActionResult {
    status: DbStatus;
}

/**
 * 获取系统信息
 * @returns 系统信息对象
 */
const getSystemInfo = (): SystemInfo => {
    logger.info("📊 查询系统信息");

    const memInfo = Deno.memoryUsage();
    return {
        appName: config.app.name,
        env: config.app.env as "development" | "production",
        debug: config.app.debug,
        denoVersion: Deno.version.deno,
        v8Version: Deno.version.v8,
        tsVersion: Deno.version.typescript,
        memory: {
            heapTotal: `${(memInfo.heapTotal / 1024 / 1024).toFixed(2)} MB`,
            heapUsed: `${(memInfo.heapUsed / 1024 / 1024).toFixed(2)} MB`,
            external: `${(memInfo.external / 1024 / 1024).toFixed(2)} MB`,
        },
        database: {
            status: dbClient.getStatus(),
            connected: dbClient.isConnected(),
        },
        uptime: `${(performance.now() / 1000).toFixed(2)} 秒`,
    };
};

/**
 * 开启数据库连接
 * @returns 操作结果
 */
const openDatabase = async (): Promise<{ success: boolean; status: DbStatus; message: string }> => {
    logger.info("🔌 收到开启数据库请求");

    if (dbClient.isConnected()) {
        logger.warn("⚠️ 数据库已处于连接状态");
        return { success: true, status: dbClient.getStatus(), message: "数据库已经处于连接状态" };
    }

    try {
        const dbCfg = config.database;
        await dbClient.open({
            host: dbCfg.host,
            port: dbCfg.port,
            database: dbCfg.database,
            username: dbCfg.username,
            password: dbCfg.password,
            dialect: "mysql",
            logging: dbCfg.logging ? (sql: string) => logger.debug(`SQL: ${sql}`) : false,
        });
        logger.info("✅ 数据库连接已开启");
        return { success: true, status: dbClient.getStatus(), message: "数据库连接已开启" };
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(`❌ 开启数据库连接失败: ${message}`);
        return { success: false, status: dbClient.getStatus(), message: `开启数据库连接失败: ${message}` };
    }
};

/**
 * 关闭数据库连接
 * @returns 操作结果
 */
const closeDatabase = async (): Promise<{ success: boolean; status: DbStatus; message: string }> => {
    logger.info("🔌 收到关闭数据库请求");

    if (!dbClient.isConnected()) {
        logger.warn("⚠️ 数据库已处于关闭状态");
        return { success: true, status: dbClient.getStatus(), message: "数据库已经处于关闭状态" };
    }

    try {
        await dbClient.close();
        logger.info("✅ 数据库连接已关闭");
        return { success: true, status: dbClient.getStatus(), message: "数据库连接已关闭" };
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "未知错误";
        logger.error(`❌ 关闭数据库连接失败: ${message}`);
        return { success: false, status: dbClient.getStatus(), message: `关闭数据库连接失败: ${message}` };
    }
};

/**
 * 获取数据库状态
 * @returns 数据库状态信息
 */
const getDbStatus = (): { status: DbStatus; connected: boolean; statusText: string } => {
    const status = dbClient.getStatus();
    const connected = dbClient.isConnected();
    logger.info(`📊 数据库状态: ${status}`);

    return {
        status,
        connected,
        statusText: connected ? "数据库已连接" : "数据库未连接",
    };
};

export const systemService = {
    getSystemInfo,
    openDatabase,
    closeDatabase,
    getDbStatus,
};