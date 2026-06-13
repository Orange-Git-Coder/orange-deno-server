// 数据库连接管理模块
// 基于 sql.js（浏览器/Node 通用 SQLite 实现）+ Drizzle ORM
// 数据持久化到本地 .db 文件，写操作后自动保存
import initSqlJs, { type Database as SqlJsDatabase } from "sql.js";
import { drizzle } from "drizzle-orm/sql-js";
import * as schema from "./schema.ts";

// Drizzle ORM 查询实例的 TypeScript 类型
type Database = ReturnType<typeof drizzle<typeof schema>>;

// 模块级状态：Drizzle 实例、原始 sql.js 实例、数据库文件路径
let db: Database | null = null;
let sqlJsDb: SqlJsDatabase | null = null;
let dbPath = "";

/**
 * 初始化数据库连接
 * - 加载 sql.js 引擎（WASM）
 * - 如果 .db 文件已存在则读取，否则创建新数据库
 * - 自动建表（IF NOT EXISTS）
 * - 返回 Drizzle ORM 查询实例
 */
export async function initDatabase(path: string): Promise<Database> {
    if (db) return db;
    dbPath = path;

    // 初始化 sql.js WASM 引擎
    const SQL = await initSqlJs();

    // 尝试从文件加载已有数据库，不存在则创建空数据库
    try {
        const fileData = await Deno.readFile(dbPath);
        sqlJsDb = new SQL.Database(new Uint8Array(fileData));
    } catch {
        sqlJsDb = new SQL.Database();
    }

    // 启用 WAL 模式提升并发性能，启用外键约束
    sqlJsDb.run("PRAGMA journal_mode=WAL");
    sqlJsDb.run("PRAGMA foreign_keys=ON");

    // ---- 自动建表（如果表不存在则创建） ----

    // todos 表 - 待办事项
    sqlJsDb.run(`
        CREATE TABLE IF NOT EXISTS todos (
            id TEXT PRIMARY KEY NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            completed INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    `);

    // 将 sql.js 实例包装为 Drizzle ORM 查询接口
    db = drizzle(sqlJsDb, { schema });
    return db;
}

/**
 * 获取 Drizzle ORM 数据库实例
 * 首次调用前必须先执行 initDatabase()
 */
export function getDatabase(): Database {
    if (!db) {
        throw new Error("Database not initialized. Call initDatabase() first.");
    }
    return db;
}

/**
 * 将内存中的数据库状态持久化到磁盘文件
 * 在每个写操作（create/update/delete）后自动调用
 */
export async function saveDatabase(): Promise<void> {
    if (!sqlJsDb) return;
    const data = sqlJsDb.export(); // 导出整个数据库为 Uint8Array
    await Deno.writeFile(dbPath, data);
}