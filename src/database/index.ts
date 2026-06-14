// ============================================================
// 数据库统一导出
// ============================================================
import { initMySQL as _initMySQL, closeMySQL as _closeMySQL, sequelize } from "./mysql.ts";
import { initRedis as _initRedis, closeRedis as _closeRedis } from "./redis.ts";

export async function initDatabase() {
    await _initMySQL();
    _initRedis();
}

export async function gracefulShutdown() {
    await _closeMySQL();
    _closeRedis();
    Deno.exit(0);
}

export { sequelize };