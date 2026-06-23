/**
 * 基础功能测试套件
 *
 * 测试分层规范:
 *   tests/basic.test.ts         — 冒烟测试（配置、工具函数、核心模块导入）
 *   tests/modules/xxx.test.ts   — 模块集成测试
 *   tests/unit/xxx.test.ts      — 纯函数单元测试
 *
 * 运行:
 *   deno task test              — 运行全部测试
 *   deno task test:coverage     — 运行 + 覆盖率报告
 */
import { assertEquals, assertExists } from "jsr:@std/assert";
import { Hono } from "hono";

const restore = (target: Record<string, unknown>, key: string, value: unknown) => {
    target[key] = value;
};

const jsonRequest = (path: string, body: unknown, init: RequestInit = {}) => {
    return new Request(`http://localhost${path}`, {
        method: init.method ?? "POST",
        headers: {
            "Content-Type": "application/json",
            ...(init.headers ?? {}),
        },
        body: JSON.stringify(body),
    });
};

// ========== 冒烟测试（确保应用可正常启动） ==========

Deno.test("[冒烟] 应用入口模块可正常导入", async () => {
    const mod = await import("../main.ts");
    assertExists(mod);
});

Deno.test("[冒烟] 配置模块导出有效", async () => {
    const { config } = await import("../src/config/index.ts");
    assertExists(config);
    assertEquals(config.server.port, 3000);
    assertEquals(config.app.name, "orange-deno-server");
    assertExists(config.server.apiPrefix);
});

// ========== 响应工具函数 ==========

Deno.test("[工具] 响应工具函数 success/fail/error 正常", async () => {
    const { success, fail } = await import("../src/utils/response.ts");

    const s = success({ id: 1 }, "OK");
    assertEquals(s.code, 0);
    assertEquals(s.message, "OK");
    assertEquals(s.data?.id, 1);
    assertExists(s.timestamp);

    const f = fail("错误");
    assertEquals(f.code, -1);
    assertEquals(f.message, "错误");
    assertEquals(f.data, null);
});

// ========== 错误体系 ==========

Deno.test("[错误] AppError 及其子类正常创建", async () => {
    const {
        AppError,
        ValidationError,
        AuthError,
        PermissionError,
        NotFoundError,
        ConflictError,
        DatabaseError,
        BusinessError,
        RateLimitError,
        ErrorCode,
    } = await import("../src/utils/errors.ts");

    const base = new AppError("测试错误", 400, 1001);
    assertEquals(base.statusCode, 400);
    assertEquals(base.errorCode, 1001);
    assertEquals(base.message, "测试错误");
    assertExists(base.timestamp);
    assertEquals(base.name, "AppError");

    assertEquals(new ValidationError("校验失败").statusCode, 400);
    assertEquals(new ValidationError().errorCode, ErrorCode.VALIDATION);

    assertEquals(new AuthError("未登录").statusCode, 401);
    assertEquals(new AuthError().errorCode, ErrorCode.UNAUTHORIZED);

    assertEquals(new PermissionError().statusCode, 403);
    assertEquals(new PermissionError().errorCode, ErrorCode.PERMISSION);

    assertEquals(new NotFoundError().statusCode, 404);
    assertEquals(new ConflictError().statusCode, 409);
    assertEquals(new DatabaseError().statusCode, 500);
    assertEquals(new BusinessError("自定义", 400).statusCode, 400);

    assertEquals(new RateLimitError(30).statusCode, 429);
    assertEquals(new RateLimitError(30).errorCode, ErrorCode.RATE_LIMIT);
    assertEquals(
        new RateLimitError(30).message,
        "请求过于频繁，请在 30 秒后重试",
    );

    assertEquals(ErrorCode.SUCCESS, 0);
    assertEquals(ErrorCode.DATABASE, 5001);

    const json = new ValidationError("用户名不能为空").toJSON();
    assertEquals(json.code, 400);
    assertEquals(json.message, "用户名不能为空");
    assertEquals(json.data, null);
    assertExists(json.timestamp);
});

// ========== 权限系统 ==========

Deno.test("[权限] 角色权限映射正确", async () => {
    const { getPermissionsByRole, hasPermission, Permissions } = await import(
        "../src/config/permissions.ts"
    );

    const superAdminPerms = getPermissionsByRole("超级管理员");
    assertExists(superAdminPerms.find((p) => p === Permissions.USER_READ));
    assertExists(superAdminPerms.find((p) => p === Permissions.USER_WRITE));
    assertExists(superAdminPerms.find((p) => p === Permissions.SYSTEM_MANAGE));

    const normalUserPerms = getPermissionsByRole("普通用户");
    assertExists(normalUserPerms.find((p) => p === Permissions.USER_READ));
    assertEquals(
        normalUserPerms.find((p) => p === Permissions.USER_WRITE),
        undefined,
    );

    assertEquals(hasPermission("管理员", [Permissions.USER_WRITE]), true);
    assertEquals(hasPermission("普通用户", [Permissions.USER_WRITE]), false);
    assertEquals(hasPermission("未知角色", [Permissions.USER_READ]), false);
});

// ========== 模块注册表 ==========

Deno.test("[模块] 静态注册表包含所有模块", async () => {
    const { moduleRegistries } = await import("../src/modules/index.ts");
    const names = moduleRegistries.map((m) => m.name);
    assertEquals(names.includes("auth"), true);
    assertEquals(names.includes("user"), true);
    assertEquals(names.includes("system"), true);
});

// ========== 中间件 ==========

Deno.test("[中间件] Auth 中间件函数可正常导入", async () => {
    const { authMiddleware, signAccessToken, verifyJwt } = await import(
        "../src/middleware/auth.ts"
    );
    assertEquals(typeof authMiddleware, "function");
    assertEquals(typeof signAccessToken, "function");
    assertEquals(typeof verifyJwt, "function");
});

Deno.test("[中间件] Guard 中间件函数可正常导入", async () => {
    const { guardFor, guardByModule } = await import(
        "../src/middleware/guard.ts"
    );
    assertEquals(typeof guardFor, "function");
    assertEquals(typeof guardByModule, "function");
});

Deno.test("[中间件] RateLimiter 函数可正常导入", async () => {
    const { rateLimiter, loginRateLimiter } = await import(
        "../src/middleware/rate-limiter.ts"
    );
    assertEquals(typeof rateLimiter, "function");
    assertEquals(typeof loginRateLimiter, "function");
});

Deno.test("[中间件] Security 函数可正常导入", async () => {
    const { securityHeaders, getRequestId } = await import(
        "../src/middleware/security.ts"
    );
    assertEquals(typeof securityHeaders, "function");
    assertEquals(typeof getRequestId, "function");
});

// ========== Token Blacklist ==========

Deno.test("[安全] Token Blacklist 函数可正常导入", async () => {
    const { blacklistToken, isBlacklisted } = await import(
        "../src/middleware/token-blacklist.ts"
    );
    assertEquals(typeof blacklistToken, "function");
    assertEquals(typeof isBlacklisted, "function");
});

// ========== 数据库客户端 ==========

Deno.test("[数据库] DatabaseClient 状态枚举正确", async () => {
    const { dbClient, DbStatus } = await import("../src/database/client.ts");
    assertEquals(DbStatus.DISCONNECTED, "DISCONNECTED");
    assertEquals(DbStatus.CONNECTING, "CONNECTING");
    assertEquals(DbStatus.CONNECTED, "CONNECTED");
    assertEquals(DbStatus.ERROR, "ERROR");
    assertEquals(typeof dbClient.getStatus, "function");
    assertEquals(typeof dbClient.isConnected, "function");
    assertEquals(typeof dbClient.getPoolInfo, "function");
});

// ========== Redis ==========

Deno.test("[Redis] Redis 模块函数可正常导入", async () => {
    const { connectRedis, getRedis, isRedisAvailable, closeRedis } = await import(
        "../src/database/redis.ts"
    );
    assertEquals(typeof connectRedis, "function");
    assertEquals(typeof getRedis, "function");
    assertEquals(typeof isRedisAvailable, "function");
    assertEquals(typeof closeRedis, "function");
});

// ========== Logger ==========

Deno.test("[日志] Logger 模块可正常导入", async () => {
    const { logger, closeLogger } = await import("../src/utils/logger.ts");
    assertEquals(typeof logger.debug, "function");
    assertEquals(typeof logger.info, "function");
    assertEquals(typeof logger.warn, "function");
    assertEquals(typeof logger.error, "function");
    assertEquals(typeof closeLogger, "function");
});

// ========== Auth Behavior ==========

Deno.test("[认证] register 忽略客户端传入的高权限角色", async () => {
    const { authController } = await import("../src/modules/auth/controller.ts");
    const { userService } = await import("../src/modules/user/service.ts");

    const originalCreateUser = userService.createUser;
    let receivedRole: string | undefined;

    userService.createUser = async (data: {
        username: string;
        email: string;
        password: string;
        role?: string;
    }) => {
        receivedRole = data.role;
        return {
            id: 1,
            username: data.username,
            email: data.email,
            role: data.role ?? "普通用户",
            createdAt: new Date(),
            updatedAt: new Date(),
        };
    };

    try {
        const app = new Hono();
        app.post("/auth/register", (c) => authController.register(c));

        const response = await app.request(
            jsonRequest("/auth/register", {
                username: "tester",
                email: "tester@example.com",
                password: "secure123",
                role: "超级管理员",
            }),
        );
        const body = await response.json();

        assertEquals(response.status, 201);
        assertEquals(body.code, 0);
        assertEquals(receivedRole, "普通用户");
        assertEquals(body.data.role, "普通用户");
    } finally {
        restore(
            userService as unknown as Record<string, unknown>,
            "createUser",
            originalCreateUser,
        );
    }
});

Deno.test("[认证] logout 需要 Authorization header", async () => {
    const authRouter = (await import("../src/modules/auth/router.ts")).default;

    const response = await authRouter.request(
        new Request("http://localhost/logout", { method: "POST" }),
    );
    const body = await response.json();

    assertEquals(response.status, 401);
    assertEquals(body.code, 401);
});

Deno.test("[认证] verify 会识别已加入黑名单的 access token", async () => {
    const { authController } = await import("../src/modules/auth/controller.ts");
    const { signAccessToken } = await import("../src/middleware/auth.ts");
    const { blacklistToken } = await import("../src/middleware/token-blacklist.ts");

    const token = await signAccessToken({
        username: "tester",
        sub: "101",
        role: "普通用户",
    });
    await blacklistToken(token);

    const app = new Hono();
    app.get("/auth/verify", (c) => authController.verify(c));

    const response = await app.request(
        new Request(`http://localhost/auth/verify?token=${token}`),
    );
    const body = await response.json();

    assertEquals(response.status, 200);
    assertEquals(body.code, 0);
    assertEquals(body.data.valid, false);
});

Deno.test("[认证] refresh 会回查最新用户状态", async () => {
    const { authService } = await import("../src/modules/auth/service.ts");
    const { signRefreshToken, verifyJwt } = await import(
        "../src/middleware/auth.ts"
    );
    const { userService } = await import("../src/modules/user/service.ts");

    const originalGetUserRecordById = userService.getUserRecordById;
    userService.getUserRecordById = async (id: number) =>
        ({
            id,
            username: "fresh-user",
            email: "fresh@example.com",
            password: "hashed",
            role: "管理员",
            createdAt: new Date(),
            updatedAt: new Date(),
        }) as never;

    try {
        const refreshToken = await signRefreshToken({
            username: "stale-user",
            sub: "7",
            role: "普通用户",
        });

        const result = await authService.refresh(refreshToken);
        if ("error" in result) {
            throw new Error(`unexpected refresh failure: ${result.error}`);
        }

        const payload = await verifyJwt(result.accessToken);
        assertExists(payload);
        assertEquals(payload.username, "fresh-user");
        assertEquals(payload.role, "管理员");
    } finally {
        restore(
            userService as unknown as Record<string, unknown>,
            "getUserRecordById",
            originalGetUserRecordById,
        );
    }
});

Deno.test("[认证] 用户不存在时 refresh 失败", async () => {
    const { authService } = await import("../src/modules/auth/service.ts");
    const { signRefreshToken } = await import("../src/middleware/auth.ts");
    const { userService } = await import("../src/modules/user/service.ts");

    const originalGetUserRecordById = userService.getUserRecordById;
    userService.getUserRecordById = async () => null;

    try {
        const refreshToken = await signRefreshToken({
            username: "missing-user",
            sub: "8",
            role: "普通用户",
        });

        const result = await authService.refresh(refreshToken);
        assertEquals("error" in result, true);
        if ("error" in result) {
            assertEquals(result.error, "用户不存在，请重新登录");
        }
    } finally {
        restore(
            userService as unknown as Record<string, unknown>,
            "getUserRecordById",
            originalGetUserRecordById,
        );
    }
});
