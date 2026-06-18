/**
 * 数据库客户端模块
 * 基于 Sequelize ORM，支持开启/关闭数据库连接状态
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

class DatabaseClient {
    private sequelize: Sequelize | null = null;
    private status: DbStatus = DbStatus.DISCONNECTED;

    getStatus = (): DbStatus => this.status;
    isConnected = (): boolean => this.status === DbStatus.CONNECTED;

    open = async (config: Options): Promise<void> => {
        if (this.status === DbStatus.CONNECTED) {
            logger.warn("数据库已经处于连接状态，无需重复开启");
            return;
        }
        this.status = DbStatus.CONNECTING;
        logger.info("正在开启数据库连接...");
        try {
            this.sequelize = new Sequelize(config);
            await this.sequelize.authenticate();
            this.status = DbStatus.CONNECTED;
            logger.info("✅ 数据库连接成功");
        } catch (err: unknown) {
            this.status = DbStatus.ERROR;
            const details = err instanceof Error
                ? (err.message ? err.message : `${err.constructor.name}`)
                : (typeof err === "string" ? err : JSON.stringify(err));
            logger.error(`❌ 数据库连接失败: ${details}`);
            throw new DatabaseError(`数据库连接失败: ${details}`);
        }
    };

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
            const errorMessage = err instanceof Error
                ? err.message
                : "未知错误";
            logger.error(`❌ 关闭数据库连接时出错: ${errorMessage}`);
            throw new DatabaseError(`关闭数据库失败: ${errorMessage}`);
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
