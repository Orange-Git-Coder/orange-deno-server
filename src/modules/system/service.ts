/**
 * 系统管理模块服务层
 */

import { errMsg } from "../../utils/response.ts";
import { dbClient, DbStatus } from "../../database/client.ts";
import { config } from "../../config/index.ts";

export interface SystemInfo {
    appName: string;
    env: "development" | "production";
    debug: boolean;
    denoVersion: string;
    v8Version: string;
    tsVersion: string;
    memory: { heapTotal: string; heapUsed: string; external: string };
    database: { status: DbStatus; connected: boolean };
    uptime: string;
}

const getSystemInfo = (): SystemInfo => {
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

const openDatabase = async (): Promise<
    { success: boolean; status: DbStatus; message: string }
> => {
    if (dbClient.isConnected()) {
        return {
            success: true,
            status: dbClient.getStatus(),
            message: "数据库已经处于连接状态",
        };
    }
    try {
        const dbCfg = config.database;
        await dbClient.open(dbCfg);
        return {
            success: true,
            status: dbClient.getStatus(),
            message: "数据库连接已开启",
        };
    } catch (err: unknown) {
        return { success: false, status: dbClient.getStatus(), message: errMsg(err) };
    }
};

const closeDatabase = async (): Promise<
    { success: boolean; status: DbStatus; message: string }
> => {
    if (!dbClient.isConnected()) {
        return {
            success: true,
            status: dbClient.getStatus(),
            message: "数据库已经处于关闭状态",
        };
    }
    try {
        await dbClient.close();
        return {
            success: true,
            status: dbClient.getStatus(),
            message: "数据库连接已关闭",
        };
    } catch (err: unknown) {
        return { success: false, status: dbClient.getStatus(), message: errMsg(err) };
    }
};

const getDbStatus = (): {
    status: DbStatus;
    connected: boolean;
    statusText: string;
} => {
    const status = dbClient.getStatus();
    return {
        status,
        connected: dbClient.isConnected(),
        statusText: dbClient.isConnected() ? "数据库已连接" : "数据库未连接",
    };
};

export const systemService = {
    getSystemInfo,
    openDatabase,
    closeDatabase,
    getDbStatus,
};
