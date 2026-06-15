/**
 * 数据库客户端模块
 * 基于 Sequelize ORM，支持开启/关闭数据库连接状态
 */

import { Sequelize, type Options } from "sequelize";
import { logger } from "../core/logger.ts";
import { DatabaseError } from "../core/errors.ts";

/**
 * 数据库连接状态枚举
 */
export enum DbStatus {
    /** 已关闭/未连接 */
    DISCONNECTED = "DISCONNECTED",
    /** 连接中 */
    CONNECTING = "CONNECTING",
    /** 已连接 */
    CONNECTED = "CONNECTED",
    /** 连接失败 */
    ERROR = "ERROR",
}

/**
 * 数据库客户端类
 * 管理 Sequelize 实例的生命周期
 */
class DatabaseClient {
    /** Sequelize 实例 */
    private sequelize: Sequelize | null = null;
    /** 当前数据库连接状态 */
    private status: DbStatus = DbStatus.DISCONNECTED;

    /**
     * 获取当前数据库连接状态
     */
    getStatus = (): DbStatus => this.status;

    /**
     * 检查数据库是否已连接
     */
    isConnected = (): boolean => this.status === DbStatus.CONNECTED;

    /**
     * 开启数据库连接
     * @param config - 数据库连接配置
     */
    open = async (config: Options): Promise<void> => {
        if (this.status === DbStatus.CONNECTED) {
            logger.warn("数据库已经处于连接状态，无需重复开启");
            return;
        }

        this.status = DbStatus.CONNECTING;
        logger.info("正在开启数据库连接...");

        try {
            this.sequelize = new Sequelize(config);
            // 测试连接是否成功
            await this.sequelize.authenticate();
            this.status = DbStatus.CONNECTED;
            logger.info("✅ 数据库连接成功");
        } catch (err: unknown) {
            this.status = DbStatus.ERROR;
            const errorMessage = err instanceof Error ? err.message : "未知错误";
            logger.error(`❌ 数据库连接失败: ${errorMessage}`);
            throw new DatabaseError(`数据库连接失败: ${errorMessage}`);
        }
    };

    /**
     * 关闭数据库连接
     */
    close = async (): Promise<void> => {
        if (this.status === DbStatus.DISCONNECTED) {
            logger.warn("数据库已经处于关闭状态，无需重复关闭");
            return;
        }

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
            const errorMessage = err instanceof Error ? err.message : "未知错误";
            logger.error(`❌ 关闭数据库连接时出错: ${errorMessage}`);
            throw new DatabaseError(`关闭数据库失败: ${errorMessage}`);
        }
    };

    /**
     * 获取 Sequelize 实例（必须先开启连接）
     * @returns Sequelize 实例
     */
    getSequelize = (): Sequelize => {
        if (!this.sequelize || this.status !== DbStatus.CONNECTED) {
            throw new DatabaseError(
                "数据库未连接，请先调用 open() 开启数据库连接"
            );
        }
        return this.sequelize;
    };
}

/** 全局单例数据库客户端 */
export const dbClient = new DatabaseClient();