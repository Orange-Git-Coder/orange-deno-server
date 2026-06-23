/**
 * 路由守卫中间件
 * 基于 JWT payload 中的 role，校验路由所需权限
 *
 * 使用方式：
 *   import { guardByModule } from "../../middleware/guard.ts";
 *   userRouter.use("*", guardByModule("user"));
 *   // 或手动指定权限: userRouter.post("/", guardFor([Permissions.USER_WRITE]), handler)
 */

import type { Context, Next } from "hono";
import { logger } from "../utils/logger.ts";
import { ts } from "../utils/response.ts";
import { hasPermission, type Permission, routeGuards } from "../config/permissions.ts";
import type { JwtPayload } from "./auth.ts";

/**
 * 从上下文中提取用户角色
 * 鉴权中间件会将 JwtPayload 存在 c.var.user 中
 */
const getRole = (c: Context): string | null => {
    const user = c.get("user") as JwtPayload | undefined;
    return user?.role ?? null;
};

/**
 * 权限校验失败时返回 403
 */
const forbidden = (c: Context, message: string) => {
    logger.warn(`403 权限不足: ${message}`);
    return c.json(
        {
            code: 403,
            message: `权限不足: ${message}`,
            data: null,
            timestamp: ts(),
        },
        403 as never,
    );
};

/**
 * 校验指定权限 — 通用守卫工厂
 * @param required 所需权限列表（满足其一即可）
 */
export const guardFor = (required: Permission[]) => {
    return async (c: Context, next: Next) => {
        const role = getRole(c);
        if (!role) return forbidden(c, "未获取到用户角色信息");

        if (!hasPermission(role, required)) {
            return forbidden(c, `角色 "${role}" 无此操作权限`);
        }

        await next();
    };
};

/**
 * 按模块配置自动守卫 — 从 routeGuards 查表匹配
 * @param moduleName 模块名称（与 routeGuards 中的 key 对应）
 */
export const guardByModule = (moduleName: string) => {
    return async (c: Context, next: Next) => {
        const configs = routeGuards[moduleName];

        // 该模块无配置，放行
        if (!configs || configs.length === 0) {
            return await next();
        }

        const reqMethod = c.req.method.toUpperCase();
        const reqPath = c.req.routePath || "/";

        // 匹配路由配置
        const matched = configs.find((cfg) => {
            const methodMatch = cfg.method === "ALL" ||
                cfg.method === reqMethod;
            const pathMatch = matchPath(cfg.path, reqPath);
            return methodMatch && pathMatch;
        });

        if (!matched) {
            // 无匹配的权限配置，放行（未配置守卫的路由不受限制）
            return await next();
        }

        const role = getRole(c);
        if (!role) return forbidden(c, "未获取到用户角色信息");

        if (!hasPermission(role, matched.permissions)) {
            return forbidden(c, `角色 "${role}" 无此操作权限`);
        }

        await next();
    };
};

/**
 * 简易路径匹配（支持 :param 和通配符 *）
 */
const matchPath = (pattern: string, actual: string): boolean => {
    // 精确匹配
    if (pattern === actual) return true;

    // 通配符 /* 匹配所有子路径
    if (pattern === "/*") return true;

    // 动态参数匹配（如 /:id 匹配 /123）
    const patternParts = pattern.split("/").filter(Boolean);
    const actualParts = actual.split("/").filter(Boolean);

    if (patternParts.length !== actualParts.length) return false;

    for (let i = 0; i < patternParts.length; i++) {
        if (patternParts[i].startsWith(":")) continue; // 动态参数，跳过
        if (patternParts[i] !== actualParts[i]) return false;
    }

    return true;
};
