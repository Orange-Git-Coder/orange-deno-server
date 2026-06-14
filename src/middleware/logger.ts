// ============================================================
// 请求日志中间件
// ============================================================
import type { MiddlewareHandler } from "hono";

export function requestLogger(): MiddlewareHandler {
    return async (c, next) => {
        const requestId = c.req.header("X-Request-Id") ?? crypto.randomUUID();
        c.set("requestId", requestId);
        c.res.headers.set("X-Request-Id", requestId);

        const start = performance.now();
        await next();
        const duration = (performance.now() - start).toFixed(2);
        const status = c.res.status;
        const color = status >= 500 ? "\x1b[31m" : status >= 400 ? "\x1b[33m" : "\x1b[32m";
        console.log(
            `${color}[${new Date().toISOString().slice(0, 19)}] [${requestId.slice(0, 8)}] ${c.req.method} ${c.req.url} → ${status} (${duration}ms)\x1b[0m`,
        );
    };
}