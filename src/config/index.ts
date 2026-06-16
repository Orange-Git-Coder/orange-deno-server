/**
 * 应用配置模块
 * 个人项目，直接硬编码配置
 */

/**
 * 应用配置对象
 */
export const config = {
    /** 服务器配置 */
    server: {
        /** 服务端口 */
        port: 3000,
        /** 服务主机地址 */
        host: "0.0.0.0",
        /** API 路由前缀 */
        apiPrefix: "/api",
    },

    /** 数据库配置 */
    database: {
        /** 是否启用数据库 */
        enabled: true,
        /** 数据库主机 */
        host: "localhost",
        /** 数据库端口 */
        port: 3306,
        /** 数据库名称 */
        database: "orange_deno",
        /** 数据库用户 */
        username: "root",
        /** 数据库密码 */
        password: "ServBay.dev",
        /** 是否启用日志 */
        logging: false,
    },

    /** JWT 配置 */
    jwt: {
        /** 签名密钥 */
        secret: "orange-deno-jwt-secret-key",
        /** Token 有效期（秒），默认 2 小时 */
        expiresIn: 7200,
    },

    /** 应用配置 */
    app: {
        /** 应用名称 */
        name: "orange-deno-server",
        /** 运行环境: development | production */
        env: "development" as "development" | "production",
        /** 是否开启调试模式 */
        debug: true,
    },

    /** CORS 配置 */
    cors: {
        /** 允许的源，* 表示允许所有 */
        origin: "*",
    },
} as const;

/** 打印当前配置 */
export const printConfig = (): void => {
    console.log("📋 当前应用配置:");
    console.log(`  应用名称: ${config.app.name}`);
    console.log(`  运行环境: ${config.app.env}`);
    console.log(`  调试模式: ${config.app.debug ? "开启" : "关闭"}`);
    console.log(`  服务地址: ${config.server.host}:${config.server.port}`);
    console.log(`  API 前缀: ${config.server.apiPrefix}`);
    console.log(
        `  数据库地址: ${config.database.host}:${config.database.port}/${config.database.database}`
    );
    console.log(`  数据库启用: ${config.database.enabled ? "是" : "否"}`);
    console.log(`  CORS 源:   ${config.cors.origin}`);
};