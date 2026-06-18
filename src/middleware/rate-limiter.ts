/**
 * 请求频率限制中间件
 * 基于内存 Map 的简易限流，按 IP + 路由分组计数
 * 生产环境建议替换为 Redis 实现
 */

import type { Context, Next } from "hono";
import { logger } from "../utils/logger.ts";
import { config } from "../config/index.ts";

interface WindowEntry {
    count: number;
    resetAt: number;
}

/** 存储结构: key → WindowEntry */
const store = new Map<string, WindowEntry>();

/**
 * 清理过期窗口（每次请求最多检查 100 个 key）
 */
const cleanExpired = (): void => {
    const now = Date.now();
    let cleaned = 0;
    for (const [key, entry] of store) {
        if (entry.resetAt <= now) {
            store.delete(key);
            cleaned++;
            if (cleaned >= 100) break;
        }
    }
};

/**
 * 获取客户端 IP
 */
const getClientIp = (c: Context): string => {
    // 优先取 X-Forwarded-For 第一个地址
    const forwarded = c.req.header("X-Forwarded-For");
    if (forwarded) return forwarded.split(",")[0].trim();
    return c.req.header("X-Real-IP") || "127.0.0.1";
};

/**
 * 全局限流中间件
 * @param maxRequests 窗口内最大请求数（不传则用 config.rateLimit.maxRequests）
 * @param windowSeconds 时间窗口秒数（不传则用 config.rateLimit.windowSeconds）
 * @param keyPrefix 可选的 key 前缀（用于区分不同路由的限流策略）
 */
export const rateLimiter = (
    maxRequests?: number,
    windowSeconds?: number,
    keyPrefix = "global",
) => {
    const max = maxRequests ?? config.rateLimit.maxRequests;
    const window = windowSeconds ?? config.rateLimit.windowSeconds;

    return async (c: Context, next: Next) => {
        if (!config.rateLimit.enabled) {
            return await next();
        }

        cleanExpired();

        const ip = getClientIp(c);
        const key = `${keyPrefix}:${ip}`;
        const now = Date.now();

        let entry = store.get(key);

        if (!entry || entry.resetAt <= now) {
            entry = { count: 1, resetAt: now + window * 1000 };
            store.set(key, entry);
            return await next();
        }

        entry.count++;

        if (entry.count > max) {
            const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
            logger.warn(`🚫 限流触发: IP=${ip} ${keyPrefix} (${entry.count}/${max})`);
            return c.json(
                {
                    code: 429,
                    message: `请求过于频繁，请在 ${retryAfter} 秒后重试`,
                    data: null,
                    timestamp: new Date().toISOString(),
                },
                429 as never,
            );
        }

        await next();
    };
};

/**
 * 登录接口专用限流（更严格的窗口）
 */
export const loginRateLimiter = () => {
    return rateLimiter(
        config.rateLimit.loginMaxRequests,
        config.rateLimit.windowSeconds,
        "login",
    );
};