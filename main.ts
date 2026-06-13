// ============================================================
// 应用入口文件
// 初始化数据库连接 → 加载路由 → 启动 HTTP 服务器
// ============================================================
import { initDatabase } from "./src/db/connection.ts";
import { config } from "./src/config/index.ts";
import "./src/app.ts"; // 导入后自动注册所有路由
import { serve } from "./src/router.ts";

// 初始化数据库（加载或创建 SQLite 文件，自动建表）
await initDatabase(config.db_path);
console.log("💾 database initialized: " + config.db_path);
console.log("🚀 server running on http://localhost:" + config.port);

// 启动 HTTP 服务器，监听指定端口
serve(config.port);