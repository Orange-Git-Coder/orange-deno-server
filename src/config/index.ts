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
        apiPrefix: "/api/v1",
        /** 优雅关闭超时（毫秒） */
        shutdownTimeout: 30000,
        /** 健康检查：事件循环延迟阈值（毫秒） */
        healthEventLoopThreshold: 200,
    },

    /** 数据库配置 */
    database: {
        /** 是否启用数据库 */
        enabled: false,
        /** 数据库方言: mysql | sqlite | mongodb */
        dialect: "mysql" as "mysql" | "sqlite" | "mongodb",
        /** 是否启用 SQL 日志 */
        logging: false,

        // ---------- MySQL / SQLite (Sequelize) 共用 ----------
        /** 数据库主机 (MySQL only) */
        host: "localhost",
        /** 数据库端口 (MySQL only) */
        port: 3306,
        /** 数据库名称 (MySQL) / 文件名不含扩展名 (SQLite) */
        database: "orange_deno",
        /** 数据库用户 (MySQL only) */
        username: "root",
        /** 数据库密码 (MySQL only) */
        password: "ServBay.dev",

        // ---------- SQLite 专属 ----------
        /** SQLite 文件存放目录 */
        sqliteStorage: "./data",

        // ---------- MongoDB 专属 ----------
        /** MongoDB 连接 URI */
        mongoUri: "mongodb://localhost:27017/orange_deno",
        /** MongoDB 连接池大小 */
        mongoPoolSize: 10,
    },

    /** JWT 配置 */
    jwt: {
        /** 签名密钥 */
        secret: "orange-deno-jwt-secret-key",
        /** Access Token 有效期（秒），默认 2 小时 */
        expiresIn: 7200,
        /** Refresh Token 密钥（建议与 secret 不同） */
        refreshSecret: "orange-deno-refresh-secret-key",
        /** Refresh Token 有效期（秒），默认 7 天 */
        refreshExpiresIn: 604800,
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
        /** 请求体最大大小 */
        maxBodySize: "10mb" as string,
    },

    /** 分页配置 */
    pagination: {
        /** 默认每页条数 */
        defaultPageSize: 10,
        /** 最大每页条数 */
        maxPageSize: 100,
    },

    /** 日志配置 */
    log: {
        /** 日志级别: debug | info | warn | error */
        level: "info" as "debug" | "info" | "warn" | "error",
    },

    /** 密码策略 */
    password: {
        /** 最小长度 */
        minLength: 6,
        /** 最大长度 */
        maxLength: 128,
        /** 是否要求特殊字符 */
        requireSpecialChar: false,
        /** 是否要求数字 */
        requireNumber: false,
        /** 是否要求大写字母 */
        requireUppercase: false,
        /** 最大连续登录失败次数（达到后锁定） */
        maxLoginAttempts: 5,
        /** 登录锁定时间（秒） */
        lockDuration: 900,
    },

    /** 频率限制 */
    rateLimit: {
        /** 是否启用 */
        enabled: false,
        /** 时间窗口（秒） */
        windowSeconds: 60,
        /** 每窗口最大请求数（全局） */
        maxRequests: 100,
        /** 登录接口每窗口最大请求数 */
        loginMaxRequests: 10,
    },

    /** Redis 配置 */
    redis: {
        /** 是否启用 Redis */
        enabled: true,
        /** Redis 主机 */
        host: "localhost",
        /** Redis 端口 */
        port: 6379,
        /** Redis 密码（无密码留空字符串） */
        password: "",
        /** Redis 数据库索引 */
        db: 0,
        /** 键前缀（避免多项目冲突） */
        keyPrefix: "orange:",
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
        `  数据库地址: ${config.database.host}:${config.database.port}/${config.database.database}`,
    );
    console.log(`  数据库方言: ${config.database.dialect}`);
    console.log(`  数据库启用: ${config.database.enabled ? "是" : "否"}`);
    console.log(`  CORS 源:   ${config.cors.origin}`);
    console.log(`  日志级别: ${config.log.level}`);
    console.log(
        `  分页大小: ${config.pagination.defaultPageSize} (最大${config.pagination.maxPageSize})`,
    );
    console.log(
        `  限流窗口: ${config.rateLimit.windowSeconds}s / ${config.rateLimit.maxRequests}次`,
    );
    console.log(`  密码最小长度: ${config.password.minLength}`);
};
