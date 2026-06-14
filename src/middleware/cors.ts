// ============================================================
// CORS 中间件
// ============================================================
import { cors } from "hono/cors";
import { config } from "../config/constants.ts";

export function corsMiddleware() {
    return cors({
        origin: config.cors.origin,
        allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
        exposeHeaders: ["Content-Length", "X-Request-Id"],
        maxAge: config.cors.maxAge,
        credentials: true,
    });
}