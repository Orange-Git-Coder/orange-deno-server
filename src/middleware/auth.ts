/**
 * JWT 鉴权中间件
 * 从 Authorization header 中提取 Bearer token 并验证
 */

import type { Context, Next } from "hono";
import { jwtVerify, SignJWT } from "jose";
import { config } from "../config/index.ts";
import { logger } from "../utils/logger.ts";

/** JWT Payload 类型 */
export interface JwtPayload {
    username: string;
    sub: string;
    iat?: number;
    exp?: number;
}

const secretKey = new TextEncoder().encode(config.jwt.secret);

/**
 * 签发 JWT Token
 */
export const signJwt = async (payload: { username: string; sub: string }): Promise<string> => {
    return await new SignJWT({ ...payload })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime(`${config.jwt.expiresIn}s`)
        .sign(secretKey);
};

/**
 * 验证 JWT Token
 */
export const verifyJwt = async (token: string): Promise<JwtPayload | null> => {
    try {
        const { payload } = await jwtVerify(token, secretKey);
        return payload as unknown as JwtPayload;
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
                    401 as never
                );
            }
            await next();
            return;
        }

        const token = authHeader.slice(7);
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
                401 as never
            );
        }

        c.set("user", payload);
        await next();
    };
};