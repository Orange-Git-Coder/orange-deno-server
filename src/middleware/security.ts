/**
 * 安全响应头 + 请求ID 中间件
 * 为所有响应添加安全头，并为每个请求注入唯一 requestId
 */
import type { Context, Next } from "hono";
import { logger } from "../utils/logger.ts";

/** 生成简短的唯一请求 ID */
const generateRequestId = (): string => {
    return `req_${Date.now().toString(36)}_${
        Math.random().toString(36).slice(2, 8)
    }`;
};

/**
 * 安全头中间件
 * 注入 requestId + 安全响应头 + 响应时间头
 */
export const securityHeaders = () => {
    return async (c: Context, next: Next) => {
        const requestId = generateRequestId();
        c.set("requestId", requestId);

        // 注入安全响应头
        c.res.headers.set("X-Request-Id", requestId);
        c.res.headers.set("X-Content-Type-Options", "nosniff");
        c.res.headers.set("X-Frame-Options", "DENY");
        c.res.headers.set("X-XSS-Protection", "1; mode=block");
        c.res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
        c.res.headers.set(
            "Strict-Transport-Security",
            "max-age=31536000; includeSubDomains",
        );
        c.res.headers.set(
            "Permissions-Policy",
            "camera=(), microphone=(), geolocation=()",
        );

        await next();
    };
};

/**
 * 从上下文中安全获取 requestId
 */
export const getRequestId = (c: Context): string => {
    return (c.get("requestId") as string) ?? "unknown";
};
