// ============================================================
// 应用配置
// 从环境变量读取配置，提供默认值
// ============================================================

export const config = {
    /** HTTP 服务监听端口，默认 3000 */
    port: parseInt(Deno.env.get("PORT") || "3000"),
    /** 运行环境：development / production */
    env: Deno.env.get("DENO_ENV") || "development",
    /** SQLite 数据库文件路径，默认项目根目录下的 data.db */
    db_path: Deno.env.get("DB_PATH") || "./data.db",
};