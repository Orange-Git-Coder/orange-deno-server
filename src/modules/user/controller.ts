// ============================================================
// 用户模块 - 控制器 (Hono Routes)
// ============================================================
import { Hono } from "hono";
import { validateJson } from "../../middleware/validate.ts";
import { createUserSchema, updateUserSchema } from "./types.ts";
import type { CreateUserBody, UpdateUserBody } from "./types.ts";
import { ok, created, fail, deleted } from "../../middleware/response.ts";
import * as svc from "./service.ts";

export const userController = new Hono();

userController.get("/", async (c) => {
    return ok(c, await svc.list());
});

userController.get("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    if (isNaN(id)) return fail(c, "无效的用户 ID", 400);
    return ok(c, await svc.detail(id));
});

userController.post("/", validateJson(createUserSchema), async (c) => {
    // deno-lint-ignore no-explicit-any
    const body = (c as any).get("validatedBody") as CreateUserBody;
    return created(c, await svc.create(body));
});

userController.put("/:id", validateJson(updateUserSchema), async (c) => {
    const id = Number(c.req.param("id"));
    if (isNaN(id)) return fail(c, "无效的用户 ID", 400);
    // deno-lint-ignore no-explicit-any
    const body = (c as any).get("validatedBody") as UpdateUserBody;
    return ok(c, await svc.update(id, body));
});

userController.delete("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    if (isNaN(id)) return fail(c, "无效的用户 ID", 400);
    await svc.remove(id);
    return deleted(c);
});