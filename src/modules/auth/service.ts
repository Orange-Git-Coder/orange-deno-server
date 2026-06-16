/**
 * 认证模块服务层
 * 基于 bcrypt 密码哈希 + JWT Token
 */

import * as bcrypt from "bcryptjs";
import { logger } from "../../utils/logger.ts";
import { UserModel } from "../../database/models.ts";
import { signJwt, verifyJwt } from "../../middleware/auth.ts";

const login = async (
    username: string, password: string
): Promise<{ token: string; username: string; expiresIn: number } | { error: string }> => {
    logger.info(`🔑 用户登录请求: ${username}`);
    if (!username || !password) return { error: "用户名和密码不能为空" };
    if (password.length < 6) return { error: "密码长度不能少于6位" };

    const user = await UserModel.findOne({ where: { username } });
    if (!user) { logger.warn(`⚠️ 登录失败: 用户 ${username} 不存在`); return { error: "用户名或密码错误" }; }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) { logger.warn(`⚠️ 登录失败: 用户 ${username} 密码错误`); return { error: "用户名或密码错误" }; }

    const token = await signJwt({ username: user.username, sub: String(user.id) });
    logger.info(`✅ 用户 ${username} 登录成功`);
    return { token, username, expiresIn: 7200 };
};

const logout = async (_token: string): Promise<void> => {
    logger.info("🚪 用户登出请求（JWT 无状态，客户端删除 token 即可）");
};

const verifyToken = async (token: string): Promise<boolean> => {
    if (!token) return false;
    return await verifyJwt(token) !== null;
};

export const authService = { login, logout, verifyToken };