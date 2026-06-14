// ============================================================
// 认证模块 - 控制器（骨架）
// ============================================================
import { Hono } from "hono";
import { ok } from "../../middleware/response.ts";

export const authController = new Hono();

authController.get("/", (c) => {
    return ok(c, { message: "auth module" });
});