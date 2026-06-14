// ============================================================
// MySQL — Sequelize 连接管理
// ============================================================
import { Sequelize } from "sequelize";
import { config } from "../config/constants.ts";

export const sequelize = new Sequelize({
    host: config.mysql.host,
    port: config.mysql.port,
    username: config.mysql.user,
    password: config.mysql.password,
    database: config.mysql.database,
    dialect: "mysql",
    logging: false,
});

export async function initMySQL(): Promise<void> {
    try {
        await sequelize.authenticate();
        await sequelize.sync(); // 自动建表（开发用，生产请用迁移）
        console.log("✅ MySQL 连接成功:", config.mysql.database);
    } catch (e) {
        console.error("❌ MySQL 连接失败:", config.mysql.database, e);
        Deno.exit(1);
    }
}

export async function closeMySQL() {
    console.log("🛑 正在关闭 MySQL 连接...");
    await sequelize.close();
}