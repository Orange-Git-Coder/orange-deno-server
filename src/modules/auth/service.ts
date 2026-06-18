/**
 * 认证模块服务层
 * 基于 bcrypt 密码哈希 + JWT 双 Token + 密码策略校验 + 登录锁定 + Token 黑名单
 */

import * as bcrypt from "bcryptjs";
import { logger } from "../../utils/logger.ts";
import { UserModel } from "../../database/models.ts";
import {
    signAccessToken,
    signRefreshToken,
    verifyJwt,
    verifyRefreshToken,
} from "../../middleware/auth.ts";
import { blacklistToken } from "../../middleware/token-blacklist.ts";
import { config } from "../../config/index.ts";

/** 登录失败计数器（内存，key: username） */
const loginAttempts = new Map<string, { count: number; lockedUntil: number }>();

/**
 * 密码强度校验
 */
const validatePasswordStrength = (password: string): string | null => {
    const cfg = config.password;
    if (password.length < cfg.minLength) {
        return `密码长度不能少于${cfg.minLength}位`;
    }
    if (password.length > cfg.maxLength) {
        return `密码长度不能超过${cfg.maxLength}位`;
    }
    if (cfg.requireNumber && !/[0-9]/.test(password)) return "密码必须包含数字";
    if (cfg.requireUppercase && !/[A-Z]/.test(password)) {
        return "密码必须包含大写字母";
    }
    if (cfg.requireSpecialChar && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
        return "密码必须包含特殊字符";
    }
    return null;
};

/**
 * 检查并更新登录失败计数
 * @returns null 表示允许尝试，否则返回剩余锁定秒数
 */
const checkLoginLock = (username: string): number | null => {
    const cfg = config.password;
    const entry = loginAttempts.get(username);
    if (!entry) return null;

    const now = Date.now();
    // 锁定已过期，清除记录
    if (entry.lockedUntil <= now) {
        loginAttempts.delete(username);
        return null;
    }

    // 仍在锁定中
    return Math.ceil((entry.lockedUntil - now) / 1000);
};

/**
 * 记录登录失败
 */
const recordLoginFailure = (username: string): void => {
    const cfg = config.password;
    const now = Date.now();
    const entry = loginAttempts.get(username);

    if (!entry || entry.lockedUntil <= now) {
        loginAttempts.set(username, {
            count: 1,
            lockedUntil: 0,
        });
        return;
    }

    entry.count++;
    if (entry.count >= cfg.maxLoginAttempts) {
        entry.lockedUntil = now + cfg.lockDuration * 1000;
        logger.warn(
            `🔒 用户 ${username} 登录失败次数达上限，已锁定 ${cfg.lockDuration} 秒`,
        );
    }
};

/**
 * 登录成功后清除失败计数
 */
const clearLoginAttempts = (username: string): void => {
    loginAttempts.delete(username);
};

const login = async (
    username: string,
    password: string,
): Promise<
    | {
        accessToken: string;
        refreshToken: string;
        username: string;
        expiresIn: number;
    }
    | { error: string }
> => {
    logger.info(`🔑 用户登录请求: ${username}`);
    if (!username || !password) return { error: "用户名和密码不能为空" };

    // 检查是否被锁定
    const lockRemaining = checkLoginLock(username);
    if (lockRemaining !== null) {
        logger.warn(`🔒 用户 ${username} 已被锁定，剩余 ${lockRemaining} 秒`);
        return { error: `账号已被锁定，请在 ${lockRemaining} 秒后重试` };
    }

    const user = await UserModel.findOne({ where: { username } });
    if (!user) {
        logger.warn(`⚠️ 登录失败: 用户 ${username} 不存在`);
        recordLoginFailure(username);
        return { error: "用户名或密码错误" };
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
        logger.warn(`⚠️ 登录失败: 用户 ${username} 密码错误`);
        recordLoginFailure(username);
        return { error: "用户名或密码错误" };
    }

    clearLoginAttempts(username);

    const tokenPayload = {
        username: user.username,
        sub: String(user.id),
        role: user.role,
    };
    const accessToken = await signAccessToken(tokenPayload);
    const refreshToken = await signRefreshToken(tokenPayload);

    logger.info(`✅ 用户 ${username} 登录成功`);
    return {
        accessToken,
        refreshToken,
        username,
        expiresIn: config.jwt.expiresIn,
    };
};

/**
 * 刷新 Access Token
 */
const refresh = async (refreshToken: string): Promise<
    { accessToken: string; expiresIn: number } | { error: string }
> => {
    if (!refreshToken) return { error: "Refresh Token 不能为空" };

    const payload = await verifyRefreshToken(refreshToken);
    if (!payload) return { error: "Refresh Token 无效或已过期，请重新登录" };

    const newAccessToken = await signAccessToken({
        username: payload.username,
        sub: payload.sub,
        role: payload.role,
    });

    logger.info(`🔄 用户 ${payload.username} 刷新 Token 成功`);
    return { accessToken: newAccessToken, expiresIn: config.jwt.expiresIn };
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
    return (await verifyJwt(token)) !== null;
};

export const authService = {
    login,
    logout,
    verifyToken,
    refresh,
    validatePasswordStrength,
};

export { validatePasswordStrength };
