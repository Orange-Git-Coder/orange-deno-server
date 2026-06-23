/**
 * JWT Token 黑名单
 * Redis 优先，不可用时回退内存 Map
 *
 * 优化点：
 *   - isBlacklistedByPayload() 跳过重复的 JWT 验证（authMiddleware 已验证过）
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

// ======== Key 构造 ========

/** 轻量 JWT payload 最小子集 */
interface JwtSubset {
    sub?: unknown;
    iat?: unknown;
}

/** 从已解码的 payload 构造黑名单 key（跳过重复的 jwtVerify） */
const blacklistKeyFromPayload = (payload: JwtSubset): string | null => {
    if (payload.sub == null || payload.iat == null) return null;
    return `${payload.sub}_${payload.iat}`;
};

/** 从原始 token 构造黑名单 key（需要 jwtVerify） */
const blacklistKey = async (token: string): Promise<string | null> => {
    try {
        const { payload } = await jwtVerify(token, accessKey);
        return blacklistKeyFromPayload(payload as JwtSubset);
    } catch {
        return null;
    }
};

// ======== 内存查询工具 ========

const memoryCheckAndClean = (key: string): boolean => {
    const entry = memoryStore.get(key);
    if (!entry) return false;
    if (entry.expiresAt <= Date.now()) {
        memoryStore.delete(key);
        return false;
    }
    return true;
};

// ======== 统一接口 ========

/**
 * 将 token 加入黑名单
 */
export const blacklistToken = async (token: string): Promise<boolean> => {
    if (!token) return false;
    const key = await blacklistKey(token);
    if (!key) return false;

    const ttl = config.jwt.expiresIn;

    if (isRedisAvailable()) {
        return await redisBlacklist.add(key, ttl);
    }

    memoryStore.set(key, { key, expiresAt: Date.now() + ttl * 1000 });
    return true;
};

/**
 * 检查 token 是否在黑名单中（从原始 token 字符串，需要 JWT 验证）
 */
export const isBlacklisted = async (token: string): Promise<boolean> => {
    if (!token) return false;
    const key = await blacklistKey(token);
    if (!key) return false;

    if (isRedisAvailable()) {
        return await redisBlacklist.check(key);
    }

    return memoryCheckAndClean(key);
};

/**
 * 检查已解码的 payload 是否在黑名单中（跳过 JWT 验证）
 * 用于 authMiddleware 已验证 token 后的二次校验
 */
export const isBlacklistedByPayload = async (payload: JwtSubset): Promise<boolean> => {
    const key = blacklistKeyFromPayload(payload);
    if (!key) return false;

    if (isRedisAvailable()) {
        return await redisBlacklist.check(key);
    }

    return memoryCheckAndClean(key);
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
