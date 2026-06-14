// ============================================================
// Redis 客户端（骨架）
// ============================================================
import { config } from "../config/constants.ts";

// TODO: 安装 redis npm 包后启用
// import { createClient } from "redis";

export function initRedis() {
    console.log("🔴 Redis 未启用 (host:", config.redis.host, ")");
    // const client = createClient({ socket: { host: config.redis.host, port: config.redis.port } });
    // await client.connect();
    // return client;
}

export function closeRedis() {
    // client?.disconnect();
}