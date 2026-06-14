// ============================================================
// 应用入口
// ============================================================
import { initDatabase, gracefulShutdown } from "./src/database/index.ts";
import { createApp } from "./src/app.ts";
import { config } from "./src/config/constants.ts";

await initDatabase();
console.log("💾 数据库初始化完成");

const app = createApp(config);
console.log(`🚀 服务已启动: http://localhost:${config.port}`);

const ac = new AbortController();
Deno.addSignalListener("SIGINT", () => ac.abort());
Deno.addSignalListener("SIGTERM", () => ac.abort());

Deno.serve({ port: config.port, signal: ac.signal }, app.fetch);
await gracefulShutdown();