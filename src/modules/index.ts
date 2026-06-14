// ============================================================
// 模块注册 Barrel — deno task gen:module 自动追加
// ============================================================

// ── 路由导出 ──
export { userController } from "./user/index.ts";
export { authController } from "./auth/index.ts";

// ── 路由导入 ──
import { userController } from "./user/index.ts";
import { authController } from "./auth/index.ts";

// deno-lint-ignore no-explicit-any
export const moduleMap: Array<[string, any]> = [
    ["/api/users", userController],
    ["/api/auth", authController],
];