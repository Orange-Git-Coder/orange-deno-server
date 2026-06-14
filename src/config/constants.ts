// ============================================================
// 全局常量配置
// ============================================================

export const config = {
    port: 8000,

    mysql: {
        host: "localhost",
        port: 3306,
        user: "root",
        password: "",
        database: "orange_koa",
    },

    redis: {
        host: "localhost",
        port: 6379,
    },

    cors: {
        origin: "*" as const,
        maxAge: 86400,
    },

    storage: {
        uploads: "./storage/uploads",
        temp: "./storage/temp",
        logs: "./storage/logs",
    },
} as const;

export type AppConfig = typeof config;