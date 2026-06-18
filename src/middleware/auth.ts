/**
 * JWT 鉴权中间件
 * 支持 Access Token + Refresh Token 双 token 机制
 */

import type { Context, Next } from "hono";
import { jwtVerify, SignJWT } from "jose";
import { config } from "../config/index.ts";
import { logger } from "../utils/logger.ts";
import { isBlacklisted } from "./token-blacklist.ts";

/** JWT Payload 类型 */
export interface JwtPayload {
    username: string;
    sub: string;
    role: string;
    type: "access" | "refresh";
    iat?: number;
    exp?: number;
}

const accessKey = new TextEncoder().encode(config.jwt.secret);
const refreshKey = new TextEncoder().encode(config.jwt.refreshSecret);

/**
 * 签发 Access Token
 */
export const signAccessToken = async (payload: {
    username: string;
    sub: string;
    role: string;
}): Promise<string> => {
    return await new SignJWT({ ...payload, type: "access" })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime(`${config.jwt.expiresIn}s`)
        .sign(accessKey);
};

/**
 * 签发 Refresh Token
 */
export const signRefreshToken = async (payload: {
    username: string;
    sub: string;
    role: string;
}): Promise<string> => {
    return await new SignJWT({ ...payload, type: "refresh" })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime(`${config.jwt.refreshExpiresIn}s`)
        .sign(refreshKey);
};

/**
 * 签发 JWT Token（兼容旧接口，等同 signAccessToken）
 */
export const signJwt = signAccessToken;

/**
 * 验证 JWT Token
 */
export const verifyJwt = async (token: string): Promise<JwtPayload | null> => {
    try {
        const { payload } = await jwtVerify(token, accessKey);
        return payload as unknown as JwtPayload;
    } catch {
        return null;
    }
};

/**
 * 验证 Refresh Token
 */
export const verifyRefreshToken = async (
    token: string,
): Promise<JwtPayload | null> => {
    try {
        const { payload } = await jwtVerify(token, refreshKey);
        const p = payload as unknown as JwtPayload;
        if (p.type !== "refresh") return null;
        return p;
    } catch {
        return null;
    }
};

/**
 * JWT 鉴权中间件（Hono）
 * 验证通过后将 payload 注入 c.set("user", payload)
 */
export const authMiddleware = (required = true) => {
    return async (c: Context, next: Next) => {
        const authHeader = c.req.header("Authorization");

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            if (required) {
                logger.warn("401 未授权: 缺少 Authorization header");
                return c.json(
                    {
                        code: 401,
                        message: "未授权访问，请先登录",
                        data: null,
                        timestamp: new Date().toISOString(),
                    },
                    401 as never,
                );
            }
            await next();
            return;
        }

        const token = authHeader.slice(7);

        // 检查 token 黑名单
        const blacklisted = await isBlacklisted(token);
        if (blacklisted) {
            logger.warn("401 Token 已被注销");
            return c.json(
                {
                    code: 401,
                    message: "Token 已登出，请重新登录",
                    data: null,
                    timestamp: new Date().toISOString(),
                },
                401 as never,
            );
        }

        const payload = await verifyJwt(token);

        if (!payload) {
            logger.warn("401 Token 无效或已过期");
            return c.json(
                {
                    code: 401,
                    message: "Token 无效或已过期，请重新登录",
                    data: null,
                    timestamp: new Date().toISOString(),
                },
                401 as never,
            );
        }

        c.set("user", payload);
        c.set("accessToken", token);
        await next();
    };
};
