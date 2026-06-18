/**
 * 数据库客户端模块
 * 基于 Sequelize ORM，提供连接生命周期管理、健康检查、连接池监控
 *
 * 改进点：
 *   - 连接重试机制（指数退避）
 *   - 自动 Ping 保活（防止连接池超时）
 *   - 连接池状态监控
 *   - 优雅关闭保证
 */

import { type Options, Sequelize } from "sequelize";
import { logger } from "../utils/logger.ts";
import { DatabaseError } from "../utils/errors.ts";

export enum DbStatus {
    DISCONNECTED = "DISCONNECTED",
    CONNECTING = "CONNECTING",
    CONNECTED = "CONNECTED",
    ERROR = "ERROR",
}

/** 默认连接池配置 */
const DEFAULT_POOL = {
    max: 10,
    min: 2,
    acquire: 30000, // 获取连接最大等待时间（毫秒）
    idle: 10000, // 空闲连接超时（毫秒）
    evict: 5000, // 淘汰检查间隔（毫秒）
};

class DatabaseClient {
    private sequelize: Sequelize | null = null;
    private status: DbStatus = DbStatus.DISCONNECTED;
    private pingTimer: number | null = null;

    getStatus = (): DbStatus => this.status;
    isConnected = (): boolean => this.status === DbStatus.CONNECTED;

    /**
     * 开启数据库连接（支持重试）
     * @param config 数据库配置
     * @param retries 重试次数，默认 3
     * @param retryDelayMs 初始重试延迟毫秒，指数退避
     */
    open = async (
        config: Options,
        retries = 3,
        retryDelayMs = 1000,
    ): Promise<void> => {
        if (this.status === DbStatus.CONNECTED) {
            logger.warn("数据库已经处于连接状态，无需重复开启");
            return;
        }
        this.status = DbStatus.CONNECTING;
        logger.info("正在开启数据库连接...");

        // 合并默认连接池配置
        const finalConfig: Options = {
            ...config,
            pool: config.pool || DEFAULT_POOL,
        };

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
                const details = err instanceof Error
                    ? (err.message ? err.message : `${err.constructor.name}`)
                    : String(err);
                logger.warn(
                    `⚠️ 数据库连接失败 (${attempt}/${retries}): ${details}`,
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

    /** 启动定期 Ping 保活（每 30 秒），防止长时间无请求后连接断开 */
    private startPing = (): void => {
        this.stopPing();
        this.pingTimer = setInterval(async () => {
            if (!this.sequelize || this.status !== DbStatus.CONNECTED) return;
            try {
                await this.sequelize.authenticate();
            } catch {
                logger.warn("⚠️ 数据库 Ping 失败，连接池可能已断开");
            }
        }, 30_000);
    };

    /** 停止定期 Ping */
    private stopPing = (): void => {
        if (this.pingTimer) {
            clearInterval(this.pingTimer);
            this.pingTimer = null;
        }
    };

    /** 获取连接池状态信息 */
    getPoolInfo = (): {
        status: DbStatus;
        connected: boolean;
        poolSize?: number;
    } => {
        const pool = (this.sequelize?.connectionManager as any)?.pool;
        return {
            status: this.status,
            connected: this.isConnected(),
            poolSize: pool?.size ?? undefined,
        };
    };

    close = async (): Promise<void> => {
        if (this.status === DbStatus.DISCONNECTED) {
            return;
        }
        this.stopPing();
        logger.info("正在关闭数据库连接...");
        try {
            if (this.sequelize) {
                await this.sequelize.close();
                this.sequelize = null;
            }
            this.status = DbStatus.DISCONNECTED;
            logger.info("✅ 数据库连接已关闭");
        } catch (err: unknown) {
            this.status = DbStatus.ERROR;
            const msg = err instanceof Error ? err.message : "未知错误";
            logger.error(`❌ 关闭数据库连接时出错: ${msg}`);
            throw new DatabaseError(`关闭数据库失败: ${msg}`);
        }
    };

    getSequelize = (): Sequelize => {
        if (!this.sequelize || this.status !== DbStatus.CONNECTED) {
            throw new DatabaseError(
                "数据库未连接，请先调用 open() 开启数据库连接",
            );
        }
        return this.sequelize;
    };
}

export const dbClient = new DatabaseClient();
