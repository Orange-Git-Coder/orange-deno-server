/**
 * 数据库客户端模块
 * 多方言支持：MySQL / SQLite（Sequelize）+ MongoDB（原生驱动）
 *
 * 使用方式：
 *   await dbClient.open(config.database);
 *   const sequelize = dbClient.getSequelize();  // MySQL/SQLite
 *   const mongoDb = dbClient.getMongoDb();      // MongoDB
 */
import { type Options, Sequelize } from "sequelize";
import { type Db, MongoClient } from "mongodb";
import { logger } from "../utils/logger.ts";
import { DatabaseError } from "../utils/errors.ts";
import { errMsg } from "../utils/response.ts";
import * as path from "node:path";

export enum DbStatus {
    DISCONNECTED = "DISCONNECTED",
    CONNECTING = "CONNECTING",
    CONNECTED = "CONNECTED",
    ERROR = "ERROR",
}

export type Dialect = "mysql" | "sqlite" | "mongodb";

/** open() 接受的数据库配置 */
export interface DatabaseConfig {
    enabled: boolean;
    dialect: Dialect;
    logging: boolean;
    host: string;
    port: number;
    database: string;
    username: string;
    password: string;
    sqliteStorage: string;
    mongoUri: string;
    mongoPoolSize: number;
}

/** 默认连接池配置 */
const DEFAULT_POOL = {
    max: 10,
    min: 2,
    acquire: 30000,
    idle: 10000,
    evict: 5000,
};

class DatabaseClient {
    private sequelize: Sequelize | null = null;
    private mongoClient: MongoClient | null = null;
    private mongoDb: Db | null = null;
    private dialect: Dialect | null = null;
    private status: DbStatus = DbStatus.DISCONNECTED;
    private pingTimer: ReturnType<typeof setInterval> | null = null;

    getStatus = (): DbStatus => this.status;
    isConnected = (): boolean => this.status === DbStatus.CONNECTED;
    getDialect = (): Dialect | null => this.dialect;

    /**
     * 开启数据库连接（工厂入口，按 dialect 分发）
     */
    open = async (
        dbConfig: DatabaseConfig,
        retries = 3,
        retryDelayMs = 1000,
    ): Promise<void> => {
        if (this.status === DbStatus.CONNECTED) {
            logger.warn("数据库已经处于连接状态，无需重复开启");
            return;
        }
        this.dialect = dbConfig.dialect;

        if (dbConfig.dialect === "mongodb") {
            return this.openMongo(dbConfig, retries, retryDelayMs);
        }
        return this.openSequelize(dbConfig, retries, retryDelayMs);
    };

    // ========== Sequelize 路径 (MySQL / SQLite) ==========

    private buildSequelizeOptions = (dbConfig: DatabaseConfig): Options => {
        const logging = dbConfig.logging ? (sql: string) => logger.debug(`SQL: ${sql}`) : false;

        if (dbConfig.dialect === "sqlite") {
            return {
                dialect: "sqlite",
                storage: path.join(dbConfig.sqliteStorage, `${dbConfig.database}.sqlite`),
                logging,
                pool: DEFAULT_POOL,
            };
        }

        // MySQL
        return {
            dialect: "mysql",
            host: dbConfig.host,
            port: dbConfig.port,
            database: dbConfig.database,
            username: dbConfig.username,
            password: dbConfig.password,
            logging,
            pool: DEFAULT_POOL,
        };
    };

    private openSequelize = async (
        dbConfig: DatabaseConfig,
        retries: number,
        retryDelayMs: number,
    ): Promise<void> => {
        this.status = DbStatus.CONNECTING;
        logger.info(`正在开启数据库连接 (dialect: ${dbConfig.dialect})...`);

        const finalConfig = this.buildSequelizeOptions(dbConfig);

        for (let attempt = 1; attempt <= retries; attempt++) {
            try {
                const s = new Sequelize(finalConfig);
                await s.authenticate();
                this.sequelize = s;
                this.status = DbStatus.CONNECTED;
                this.startPing();
                logger.info(
                    `✅ 数据库连接成功` +
                        (attempt > 1 ? ` (第 ${attempt} 次重试)` : ""),
                );
                return;
            } catch (err: unknown) {
                logger.warn(
                    `⚠️ 数据库连接失败 (${attempt}/${retries}): ${errMsg(err)}`,
                );
                if (attempt < retries) {
                    const delay = retryDelayMs * 2 ** (attempt - 1);
                    logger.info(`⏳ ${delay}ms 后重试...`);
                    await new Promise((r) => setTimeout(r, delay));
                }
            }
        }

        this.status = DbStatus.ERROR;
        throw new DatabaseError("数据库连接失败，已达最大重试次数");
    };

    // ========== MongoDB 路径 ==========

    private openMongo = async (
        dbConfig: DatabaseConfig,
        retries: number,
        retryDelayMs: number,
    ): Promise<void> => {
        this.status = DbStatus.CONNECTING;
        logger.info("正在开启 MongoDB 连接...");

        for (let attempt = 1; attempt <= retries; attempt++) {
            try {
                const client = new MongoClient(dbConfig.mongoUri, {
                    maxPoolSize: dbConfig.mongoPoolSize,
                });
                await client.connect();
                const dbName = client.db().databaseName;
                this.mongoClient = client;
                this.mongoDb = client.db();
                this.status = DbStatus.CONNECTED;
                this.startPing();
                logger.info(
                    `✅ MongoDB 连接成功 (db: ${dbName})` +
                        (attempt > 1 ? ` (第 ${attempt} 次重试)` : ""),
                );
                return;
            } catch (err: unknown) {
                logger.warn(
                    `⚠️ MongoDB 连接失败 (${attempt}/${retries}): ${errMsg(err)}`,
                );
                if (attempt < retries) {
                    const delay = retryDelayMs * 2 ** (attempt - 1);
                    logger.info(`⏳ ${delay}ms 后重试...`);
                    await new Promise((r) => setTimeout(r, delay));
                }
            }
        }

        this.status = DbStatus.ERROR;
        throw new DatabaseError("MongoDB 连接失败，已达最大重试次数");
    };

    // ========== Ping 保活 ==========

    private startPing = (): void => {
        this.stopPing();
        this.pingTimer = setInterval(() => {
            if (this.status !== DbStatus.CONNECTED) return;

            if (this.dialect === "mongodb") {
                this.mongoDb?.admin().ping().catch(() => {
                    logger.warn("⚠️ MongoDB Ping 失败，连接可能已断开");
                });
                return;
            }

            this.sequelize?.authenticate().catch(() => {
                logger.warn("⚠️ 数据库 Ping 失败，连接池可能已断开");
            });
        }, 30_000);
    };

    private stopPing = (): void => {
        if (this.pingTimer) {
            clearInterval(this.pingTimer);
            this.pingTimer = null;
        }
    };

    // ========== 连接池信息 ==========

    getPoolInfo = (): {
        status: DbStatus;
        connected: boolean;
        poolSize?: number;
    } => {
        if (this.dialect === "mongodb") {
            return { status: this.status, connected: this.isConnected() };
        }
        const pool = (this.sequelize?.connectionManager as unknown as Record<string, unknown>)
            ?.pool as
                | { size?: number }
                | undefined;
        return {
            status: this.status,
            connected: this.isConnected(),
            poolSize: pool?.size ?? undefined,
        };
    };

    // ========== 关闭 ==========

    close = async (): Promise<void> => {
        if (this.status === DbStatus.DISCONNECTED) return;
        this.stopPing();
        logger.info("正在关闭数据库连接...");

        try {
            if (this.dialect === "mongodb") {
                if (this.mongoClient) {
                    await this.mongoClient.close();
                    this.mongoClient = null;
                    this.mongoDb = null;
                }
            } else {
                if (this.sequelize) {
                    await this.sequelize.close();
                    this.sequelize = null;
                }
            }
            this.status = DbStatus.DISCONNECTED;
            this.dialect = null;
            logger.info("✅ 数据库连接已关闭");
        } catch (err: unknown) {
            this.status = DbStatus.ERROR;
            logger.error(`❌ 关闭数据库连接时出错: ${errMsg(err)}`);
            throw new DatabaseError(`关闭数据库失败: ${errMsg(err)}`);
        }
    };

    // ========== 访问器 ==========

    /** 获取 Sequelize 实例（仅 MySQL/SQLite） */
    getSequelize = (): Sequelize => {
        if (!this.sequelize || this.status !== DbStatus.CONNECTED) {
            throw new DatabaseError(
                "数据库未连接，请先调用 open() 开启数据库连接",
            );
        }
        return this.sequelize;
    };

    /** 获取 MongoDB Db 句柄（仅 MongoDB） */
    getMongoDb = (): Db => {
        if (!this.mongoDb || this.status !== DbStatus.CONNECTED) {
            throw new DatabaseError(
                "MongoDB 未连接，请先调用 open() 开启数据库连接",
            );
        }
        return this.mongoDb;
    };
}

export const dbClient = new DatabaseClient();
