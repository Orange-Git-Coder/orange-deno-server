// ============================================================
// 认证中间件（骨架）
// ============================================================
import type { MiddlewareHandler } from "hono";

/**
 * JWT 认证中间件
 * 验证 Authorization: Bearer <token>
 */
export function authGuard(): MiddlewareHandler {
    return async (c, next) => {
        // TODO: 实现 JWT 验证
        // const token = c.req.header("Authorization")?.replace("Bearer ", "");
        // if (!token) return c.json({ success: false, error: "未登录" }, 401);
        // const payload = await verifyToken(token);
        // c.set("userId", payload.sub);
        await next();
    };
}