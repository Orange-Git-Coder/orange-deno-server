/**
 * 认证模块服务层 (MongoDB)
 * 基于 bcrypt 密码哈希 + JWT 双 Token
 */
import * as bcrypt from "bcryptjs";
import { logger } from "../../utils/logger.ts";
import { dbClient } from "../../database/client.ts";
import { getUserCollection } from "../../database/mongodb/collections.ts";
import { signAccessToken, signRefreshToken } from "../../middleware/auth.ts";
import { config } from "../../config/index.ts";
import { userService } from "../user/service.ts";
import type { UserDocument } from "../../database/mongodb/collections.ts";

export const loginMongo = async (
    username: string,
    password: string,
): Promise<
    | { accessToken: string; refreshToken: string; username: string; expiresIn: number }
    | { error: string }
> => {
    logger.info(`🔑 用户登录请求 (MongoDB): ${username}`);
    if (!username || !password) return { error: "用户名和密码不能为空" };

    const col = getUserCollection(dbClient.getMongoDb());
    const doc = await col.findOne({ username }) as unknown as UserDocument | null;
    if (!doc) {
        logger.warn(`⚠️ 登录失败: 用户 ${username} 不存在`);
        return { error: "用户名或密码错误" };
    }

    const valid = await bcrypt.compare(password, doc.password);
    if (!valid) {
        logger.warn(`⚠️ 登录失败: 用户 ${username} 密码错误`);
        return { error: "用户名或密码错误" };
    }

    const tokenPayload = {
        username: doc.username,
        sub: String(doc.id),
        role: doc.role,
    };
    const accessToken = await signAccessToken(tokenPayload);
    const refreshToken = await signRefreshToken(tokenPayload);

    logger.info(`✅ 用户 ${username} 登录成功`);
    return { accessToken, refreshToken, username, expiresIn: config.jwt.expiresIn };
};

export const refreshMongo = async (
    _refreshToken: string,
    _username: string,
    sub: string,
    _role: string,
): Promise<{ accessToken: string; expiresIn: number } | { error: string }> => {
    const userId = Number(sub);
    if (Number.isNaN(userId)) {
        return { error: "Refresh Token 无效或已过期，请重新登录" };
    }

    const user = await userService.getUserRecordById(userId);
    if (!user) {
        return { error: "用户不存在，请重新登录" };
    }

    const newAccessToken = await signAccessToken({
        username: user.username,
        sub: String(user.id),
        role: user.role,
    });

    logger.info(`🔄 用户 ${user.username} 刷新 Token 成功`);
    return { accessToken: newAccessToken, expiresIn: config.jwt.expiresIn };
};
