/**
 * 权限管理配置
 *
 * 定义角色、权限映射关系，用于路由守卫中间件
 *
 * 权限标识格式: "模块:操作"，如 "user:read"、"system:manage"
 *
 * 新增模块时在 modulePermissions 中追加一行即可，无需改动中间件逻辑
 */

/** 可用权限列表（模块:操作） */
export const Permissions = {
    /** 用户模块 - 读取 */
    USER_READ: "user:read",
    /** 用户模块 - 写入（创建/更新/删除） */
    USER_WRITE: "user:write",
    /** 系统模块 - 管理（数据库开关/系统信息） */
    SYSTEM_MANAGE: "system:manage",
} as const;

export type Permission = (typeof Permissions)[keyof typeof Permissions];

/** 角色权限映射表 */
export const rolePermissions: Record<string, Permission[]> = {
    "超级管理员": [
        Permissions.USER_READ,
        Permissions.USER_WRITE,
        Permissions.SYSTEM_MANAGE,
    ],
    "管理员": [
        Permissions.USER_READ,
        Permissions.USER_WRITE,
    ],
    "普通用户": [
        Permissions.USER_READ,
    ],
};

/** 路由权限配置: 路由前缀 → 方法 → 所需权限 */
export interface RouteGuardConfig {
    /** 请求方法 */
    method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH" | "ALL";
    /** 路由路径（相对于模块前缀） */
    path: string;
    /** 需要的权限（至少满足其一即可） */
    permissions: Permission[];
}

/** 各模块的路由权限配置 */
export const routeGuards: Record<string, RouteGuardConfig[]> = {
    /** 用户模块 */
    user: [
        { method: "GET", path: "/", permissions: [Permissions.USER_READ] },
        { method: "GET", path: "/:id", permissions: [Permissions.USER_READ] },
        { method: "POST", path: "/", permissions: [Permissions.USER_WRITE] },
        { method: "PUT", path: "/:id", permissions: [Permissions.USER_WRITE] },
        {
            method: "DELETE",
            path: "/:id",
            permissions: [Permissions.USER_WRITE],
        },
    ],
    /** 系统模块 */
    system: [
        { method: "ALL", path: "/*", permissions: [Permissions.SYSTEM_MANAGE] },
    ],
};

/**
 * 根据角色获取其所有权限
 */
export const getPermissionsByRole = (role: string): Permission[] => {
    return rolePermissions[role] ?? [];
};

/**
 * 检查角色是否拥有指定权限
 */
export const hasPermission = (
    role: string,
    required: Permission[],
): boolean => {
    const userPerms = getPermissionsByRole(role);
    return required.some((p) => userPerms.includes(p));
};
