/**
 * 请求频率限制中间件
 * Redis 优先（分布式共享），不可用时自动回退内存 Map
 *
 * 使用方式：
 *   app.use("*", rateLimiter());              // 全局限流
 *   authRouter.post("/login", loginRateLimiter(), handler);  // 登录专用
 *
 * 配置:
 *   config.rateLimit.enabled         - 是否启用
 *   config.rateLimit.windowSeconds   - 时间窗口
 *   config.rateLimit.maxRequests     - 全局最大请求
 *   config.rateLimit.loginMaxRequests - 登录最大请求
 */
import type { Context, Next } from "hono";
import { logger } from "../utils/logger.ts";
import { ts } from "../utils/response.ts";
import { config } from "../config/index.ts";
import { isRedisAvailable, redisRateLimit } from "../database/redis.ts";

// ======== 内存回退实现 ========

interface WindowEntry {
    count: number;
    resetAt: number;
}

const memoryStore = new Map<string, WindowEntry>();

// 定期清理过期条目（每 60 秒）
let cleanTimer: ReturnType<typeof setInterval> | null = null;

const ensureCleanTimer = (): void => {
    if (cleanTimer) return;
    cleanTimer = setInterval(() => {
        const now = Date.now();
        let cleaned = 0;
        for (const [key, entry] of memoryStore) {
            if (entry.resetAt <= now) {
                memoryStore.delete(key);
                cleaned++;
                if (cleaned >= 200) break; // 每轮最多删 200 个
            }
        }
    }, 60_000);
};

/** 停止内存存储的清理定时器（优雅关闭时调用） */
export const stopRateLimitCleanup = (): void => {
    if (cleanTimer) {
        clearInterval(cleanTimer);
        cleanTimer = null;
    }
};

ensureCleanTimer();

// ======== 工具函数 ========

const getClientIp = (c: Context): string => {
    const forwarded = c.req.header("X-Forwarded-For");
    if (forwarded) return forwarded.split(",")[0].trim();
    return c.req.header("X-Real-IP") || "127.0.0.1";
};

const rateLimitExceeded = (
    c: Context,
    retryAfter: number,
    count: number,
    max: number,
): Response => {
    logger.warn(
        `🚫 限流触发: IP=${
            getClientIp(c)
        } (${count}/${max}), 窗口${config.rateLimit.windowSeconds}s`,
    );
    return c.json(
        {
            code: 429,
            message: `请求过于频繁，请在 ${retryAfter} 秒后重试`,
            data: null,
            timestamp: ts(),
        },
        429 as never,
    );
};

// ======== 限流工厂 ========

/**
 * 创建限流中间件
 * @param maxRequests 窗口内最大请求数（默认从配置读取）
 * @param windowSeconds 时间窗口秒数（默认从配置读取）
 * @param keyPrefix 区分不同限流策略的前缀
 */
export const rateLimiter = (
    maxRequests?: number,
    windowSeconds?: number,
    keyPrefix = "global",
) => {
    const max = maxRequests ?? config.rateLimit.maxRequests;
    const window = windowSeconds ?? config.rateLimit.windowSeconds;

    return async (c: Context, next: Next) => {
        if (!config.rateLimit.enabled) return await next();

        const ip = getClientIp(c);
        const key = `${keyPrefix}:${ip}`;
        const now = Date.now();

        // Redis 优先
        if (isRedisAvailable()) {
            const count = await redisRateLimit.incr(key, window);
            if (count > max) {
                return rateLimitExceeded(c, window, count, max);
            }
            return await next();
        }

        // 内存回退
        let entry = memoryStore.get(key);

        if (!entry || entry.resetAt <= now) {
            entry = { count: 1, resetAt: now + window * 1000 };
            memoryStore.set(key, entry);
            return await next();
        }

        entry.count++;
        if (entry.count > max) {
            const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
            return rateLimitExceeded(c, retryAfter, entry.count, max);
        }

        await next();
    };
};

/**
 * 登录接口专用限流（更小的窗口、更少的请求数）
 */
export const loginRateLimiter = () =>
    rateLimiter(config.rateLimit.loginMaxRequests, config.rateLimit.windowSeconds, "login");
