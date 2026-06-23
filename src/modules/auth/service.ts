/**
 * 认证模块服务层（方言分发器）
 * 基于 bcrypt 密码哈希 + JWT 双 Token + 密码策略校验 + 登录锁定 + Token 黑名单
 */
import { logger } from "../../utils/logger.ts";
import { validateAccessToken, verifyRefreshToken } from "../../middleware/auth.ts";
import { blacklistToken } from "../../middleware/token-blacklist.ts";
import { config } from "../../config/index.ts";
import { loginSequelize, refreshSequelize } from "./service.sequelize.ts";
import { loginMongo, refreshMongo } from "./service.mongodb.ts";

// ========== 登录失败计数器（内存，dialect 无关） ==========

const loginAttempts = new Map<string, { count: number; lockedUntil: number }>();

/** 密码强度校验 */
const validatePasswordStrength = (password: string): string | null => {
    const cfg = config.password;
    if (password.length < cfg.minLength) return `密码长度不能少于${cfg.minLength}位`;
    if (password.length > cfg.maxLength) return `密码长度不能超过${cfg.maxLength}位`;
    if (cfg.requireNumber && !/[0-9]/.test(password)) return "密码必须包含数字";
    if (cfg.requireUppercase && !/[A-Z]/.test(password)) return "密码必须包含大写字母";
    if (cfg.requireSpecialChar && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        return "密码必须包含特殊字符";
    }
    return null;
};

const checkLoginLock = (username: string): number | null => {
    const entry = loginAttempts.get(username);
    if (!entry) return null;
    const now = Date.now();
    if (entry.lockedUntil <= now) {
        loginAttempts.delete(username);
        return null;
    }
    return Math.ceil((entry.lockedUntil - now) / 1000);
};

const recordLoginFailure = (username: string): void => {
    const cfg = config.password;
    const now = Date.now();
    const entry = loginAttempts.get(username);
    if (!entry || entry.lockedUntil <= now) {
        loginAttempts.set(username, { count: 1, lockedUntil: 0 });
        return;
    }
    entry.count++;
    if (entry.count >= cfg.maxLoginAttempts) {
        entry.lockedUntil = now + cfg.lockDuration * 1000;
        logger.warn(`🔒 用户 ${username} 登录失败次数达上限，已锁定 ${cfg.lockDuration} 秒`);
    }
};

const clearLoginAttempts = (username: string): void => {
    loginAttempts.delete(username);
};

// ========== 分发 ==========

const isMongo = () => config.database.dialect === "mongodb";

const login = async (
    username: string,
    password: string,
): Promise<
    | { accessToken: string; refreshToken: string; username: string; expiresIn: number }
    | { error: string }
> => {
    logger.info(`🔑 用户登录请求: ${username}`);
    if (!username || !password) return { error: "用户名和密码不能为空" };

    const lockRemaining = checkLoginLock(username);
    if (lockRemaining !== null) {
        logger.warn(`🔒 用户 ${username} 已被锁定，剩余 ${lockRemaining} 秒`);
        return { error: `账号已被锁定，请在 ${lockRemaining} 秒后重试` };
    }

    const result = isMongo()
        ? await loginMongo(username, password)
        : await loginSequelize(username, password);

    if ("error" in result) {
        recordLoginFailure(username);
    } else {
        clearLoginAttempts(username);
    }
    return result;
};

const refresh = async (
    refreshToken: string,
): Promise<{ accessToken: string; expiresIn: number } | { error: string }> => {
    if (!refreshToken) return { error: "Refresh Token 不能为空" };

    const payload = await verifyRefreshToken(refreshToken);
    if (!payload) return { error: "Refresh Token 无效或已过期，请重新登录" };

    return isMongo()
        ? await refreshMongo(refreshToken, payload.username, payload.sub, payload.role)
        : await refreshSequelize(refreshToken, payload.username, payload.sub, payload.role);
};

const logout = async (token: string): Promise<void> => {
    if (token) {
        const done = await blacklistToken(token);
        if (done) {
            logger.info("🚪 用户登出，Token 已加入黑名单");
        } else {
            logger.info("🚪 用户登出（Token 无效，无需加入黑名单）");
        }
    } else {
        logger.info("🚪 用户登出（客户端删除 token 即可）");
    }
};

const verifyToken = async (token: string): Promise<boolean> => {
    if (!token) return false;
    return (await validateAccessToken(token)) !== null;
};

export const authService = { login, logout, verifyToken, refresh, validatePasswordStrength };
export { validatePasswordStrength };
