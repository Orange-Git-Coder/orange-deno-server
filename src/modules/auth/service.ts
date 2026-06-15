/**
 * 认证模块服务层
 * 处理登录、登出、token 验证等业务逻辑
 */

import { logger } from "../../core/logger.ts";

/** 模拟已登录用户 token */
const validTokens = new Set<string>();

/**
 * 用户登录
 * @param username - 用户名
 * @param password - 密码
 * @returns 登录成功返回 token 信息，失败返回 null 和错误消息
 */
const login = (username: string, password: string): { token: string; username: string; expiresIn: number } | { error: string } => {
    logger.info(`🔑 用户登录请求: ${username}`);

    if (!username || !password) {
        logger.warn("⚠️ 登录失败: 用户名或密码为空");
        return { error: "用户名和密码不能为空" };
    }

    if (password.length < 6) {
        logger.warn("⚠️ 登录失败: 密码长度不足");
        return { error: "密码长度不能少于6位" };
    }

    const token = `token_${username}_${Date.now()}`;
    validTokens.add(token);
    logger.info(`✅ 用户 ${username} 登录成功`);

    return { token, username, expiresIn: 7200 };
};

/**
 * 用户登出
 * @param token - 用户 token
 */
const logout = (token: string): void => {
    logger.info("🚪 用户登出请求");
    if (validTokens.has(token)) {
        validTokens.delete(token);
        logger.info("✅ 用户登出成功");
    }
};

/**
 * 验证 token 是否有效
 * @param token - 用户 token
 * @returns 是否有效
 */
const verifyToken = (token: string): boolean => {
    logger.info(`🔍 验证 token: ${token ? "已提供" : "未提供"}`);
    return validTokens.has(token);
};

export const authService = {
    login,
    logout,
    verifyToken,
};