/**
 * JWT Token 黑名单
 * Redis 优先，不可用时回退内存 Map
 */
import { jwtVerify } from "jose";
import { config } from "../config/index.ts";
import { isRedisAvailable, redisBlacklist } from "../database/redis.ts";

const accessKey = new TextEncoder().encode(config.jwt.secret);

// ======== 内存回退实现 ========

interface BlacklistEntry {
  key: string;
  expiresAt: number;
}

const memoryStore = new Map<string, BlacklistEntry>();

const cleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of memoryStore) {
    if (entry.expiresAt <= now) memoryStore.delete(key);
  }
}, 60_000);

try {
  globalThis.addEventListener?.("unload", () => clearInterval(cleanupInterval));
} catch { /* ignore */ }

// ======== 统一接口 ========

/**
 * 生成黑名单 key（sub + iat）
 */
const blacklistKey = async (token: string): Promise<string | null> => {
  try {
    const { payload } = await jwtVerify(token, accessKey);
    return `${payload.sub}_${payload.iat}`;
  } catch {
    return null;
  }
};

/**
 * 将 token 加入黑名单
 */
export const blacklistToken = async (token: string): Promise<boolean> => {
  if (!token) return false;
  const key = await blacklistKey(token);
  if (!key) return false;

  const ttl = config.jwt.expiresIn;

  // Redis 优先
  if (isRedisAvailable()) {
    return await redisBlacklist.add(key, ttl);
  }

  // 内存回退
  const expiresAt = Date.now() + ttl * 1000;
  memoryStore.set(key, { key, expiresAt });
  return true;
};

/**
 * 检查 token 是否在黑名单中
 */
export const isBlacklisted = async (token: string): Promise<boolean> => {
  if (!token) return false;
  const key = await blacklistKey(token);
  if (!key) return false;

  // Redis 优先
  if (isRedisAvailable()) {
    return await redisBlacklist.check(key);
  }

  // 内存回退
  const entry = memoryStore.get(key);
  if (!entry) return false;
  if (entry.expiresAt <= Date.now()) {
    memoryStore.delete(key);
    return false;
  }
  return true;
};

/**
 * 获取黑名单大小（用于监控）
 */
export const getBlacklistSize = async (): Promise<number> => {
  if (isRedisAvailable()) {
    return await redisBlacklist.size();
  }
  return memoryStore.size;
};