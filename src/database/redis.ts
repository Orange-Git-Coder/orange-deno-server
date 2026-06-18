/**
 * Redis 客户端单例
 * 提供统一的 Redis 操作接口，未启用/不可用时自动回退到内存实现
 *
 * 改进点：
 *   - 连接重试（最多 2 次，指数退避）
 *   - 自动 Ping 保活
 *   - 内存回退无感知（对调用方透明）
 *   - 统一操作接口：黑名单 + 限流
 */
import { connect, type Redis } from "@db/redis";
import { logger } from "../utils/logger.ts";
import { config } from "../config/index.ts";

let redisClient: Redis | null = null;
let redisConnected = false;
let pingTimer: number | null = null;

// ========== 生命周期 ==========

/** 连接 Redis（支持重试） */
export const connectRedis = async (): Promise<void> => {
    if (!config.redis.enabled) {
        logger.info("⏭️  Redis 未启用，使用内存实现");
        return;
    }

    for (let attempt = 1; attempt <= 2; attempt++) {
        try {
            redisClient = await connect({
                hostname: config.redis.host,
                port: config.redis.port,
                password: config.redis.password || undefined,
                db: config.redis.db,
            });
            redisConnected = true;
            startPing();
            logger.info(
                `✅ Redis 连接成功` +
                    (attempt > 1 ? ` (第 ${attempt} 次重试)` : ""),
            );
            return;
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "未知错误";
            if (attempt < 2) {
                logger.warn(`⚠️ Redis 连接失败 (${attempt}/2): ${msg}，1s 后重试...`);
                await new Promise((r) => setTimeout(r, 1000));
            } else {
                logger.warn(`⚠️ Redis 连接失败: ${msg}，回退到内存实现`);
            }
        }
    }
    redisConnected = false;
};

/** Ping 保活（每 30 秒） */
const startPing = (): void => {
    stopPing();
    pingTimer = setInterval(async () => {
        if (!redisClient || !redisConnected) return;
        try {
            await redisClient.ping();
        } catch {
            logger.warn("⚠️ Redis Ping 失败，标记为不可用");
            redisConnected = false;
        }
    }, 30_000);
};

const stopPing = (): void => {
    if (pingTimer) {
        clearInterval(pingTimer);
        pingTimer = null;
    }
};

/** 获取 Redis 客户端 */
export const getRedis = (): Redis | null => redisConnected ? redisClient : null;

/** Redis 是否可用 */
export const isRedisAvailable = (): boolean => redisConnected;

/** 关闭 Redis 连接 */
export const closeRedis = async (): Promise<void> => {
    stopPing();
    if (redisClient) {
        try {
            redisClient.close();
        } catch { /* ignore */ }
        redisConnected = false;
        logger.info("📴 Redis 连接已关闭");
    }
};

// ========== Key 前缀工具 ==========

const prefix = config.redis.keyPrefix;

// ========== Token 黑名单 ==========

const BLACKLIST_PREFIX = `${prefix}bl:`;

const redisBlacklistAdd = async (key: string, ttlSeconds: number): Promise<boolean> => {
    const r = getRedis();
    if (!r) return false;
    await r.set(`${BLACKLIST_PREFIX}${key}`, "1", { ex: ttlSeconds });
    return true;
};

const redisBlacklistCheck = async (key: string): Promise<boolean> => {
    const r = getRedis();
    if (!r) return false;
    const val = await r.get(`${BLACKLIST_PREFIX}${key}`);
    return val === "1";
};

const redisBlacklistSize = async (): Promise<number> => {
    const r = getRedis();
    if (!r) return 0;
    const keys = await r.keys(`${BLACKLIST_PREFIX}*`);
    return keys.length;
};

export const redisBlacklist = {
    add: redisBlacklistAdd,
    check: redisBlacklistCheck,
    size: redisBlacklistSize,
};

// ========== 限流计数器 ==========

const RATELIMIT_PREFIX = `${prefix}rl:`;

const redisRateLimitIncr = async (
    key: string,
    windowSeconds: number,
): Promise<number> => {
    const r = getRedis();
    if (!r) return -1;
    const fullKey = `${RATELIMIT_PREFIX}${key}`;
    const count = await r.incr(fullKey);
    if (count === 1) {
        await r.expire(fullKey, windowSeconds);
    }
    return count;
};

export const redisRateLimit = { incr: redisRateLimitIncr };
