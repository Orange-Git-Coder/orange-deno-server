/**
 * Redis 客户端单例
 * 提供统一的 Redis 操作接口，未启用时回退到内存实现
 */
import { connect, type Redis, type RedisConnectOptions } from "@db/redis";
import { logger } from "../utils/logger.ts";
import { config } from "../config/index.ts";

let redisClient: Redis | null = null;
let redisConnected = false;

/**
 * 连接 Redis
 * 若未启用则跳过
 */
export const connectRedis = async (): Promise<void> => {
  if (!config.redis.enabled) {
    logger.info("⏭️  Redis 未启用，使用内存实现");
    return;
  }

  try {
    redisClient = await connect({
      hostname: config.redis.host,
      port: config.redis.port,
      password: config.redis.password || undefined,
      db: config.redis.db,
    });
    redisConnected = true;
    logger.info("✅ Redis 连接成功");
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "未知错误";
    logger.warn(`⚠️  Redis 连接失败: ${msg}，回退到内存实现`);
    redisConnected = false;
  }
};

/**
 * 获取 Redis 客户端（未连接返回 null）
 */
export const getRedis = (): Redis | null => {
  return redisConnected ? redisClient : null;
};

/**
 * Redis 是否可用
 */
export const isRedisAvailable = (): boolean => redisConnected;

/**
 * 关闭 Redis 连接
 */
export const closeRedis = async (): Promise<void> => {
  if (redisClient) {
    try {
      redisClient.close();
      redisConnected = false;
      logger.info("📴 Redis 连接已关闭");
    } catch { /* ignore */ }
  }
};

// ---- Token 黑名单 Redis 操作 ----

const BLACKLIST_PREFIX = `${config.redis.keyPrefix}bl:`;

/**
 * Redis 版：加入黑名单
 */
const redisBlacklistAdd = async (
  key: string,
  ttlSeconds: number,
): Promise<boolean> => {
  const r = getRedis();
  if (!r) return false;
  await r.set(`${BLACKLIST_PREFIX}${key}`, "1", { ex: ttlSeconds });
  return true;
};

/**
 * Redis 版：检查黑名单
 */
const redisBlacklistCheck = async (key: string): Promise<boolean> => {
  const r = getRedis();
  if (!r) return false;
  const val = await r.get(`${BLACKLIST_PREFIX}${key}`);
  return val === "1";
};

/**
 * 获取黑名单大小（Redis 版用 DBSIZE 估算）
 */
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

// ---- 限流计数器 Redis 操作 ----

const RATELIMIT_PREFIX = `${config.redis.keyPrefix}rl:`;

/**
 * Redis 版：递增计数并设置 TTL
 * @returns 当前计数
 */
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

export const redisRateLimit = {
  incr: redisRateLimitIncr,
};