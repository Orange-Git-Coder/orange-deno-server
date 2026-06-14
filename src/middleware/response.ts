// ============================================================
// 统一响应格式
// ============================================================
import type { Context } from "hono";

export function ok(c: Context, data: unknown, status = 200) {
    return c.json({ success: true, data }, status as 200 | 201);
}

export function created(c: Context, data: unknown) {
    return ok(c, data, 201);
}

export function fail(c: Context, error: string, status = 400) {
    return c.json({ success: false, error }, status as 400);
}

export function deleted(c: Context) {
    return c.json({ success: true, message: "删除成功" });
}