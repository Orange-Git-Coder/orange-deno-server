// ============================================================
// 全局错误处理 + 业务异常类
// ============================================================
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";

export class NotFoundError extends Error {
    constructor(message = "资源不存在") {
        super(message);
        this.name = "NotFoundError";
    }
}

export class ConflictError extends Error {
    constructor(message = "资源冲突") {
        super(message);
        this.name = "ConflictError";
    }
}

export function globalErrorHandler(err: Error, c: Context) {
    const requestId = c.get("requestId") ?? "–";

    if (err instanceof NotFoundError) {
        return c.json({ success: false, error: err.message, requestId }, { status: 404 });
    }
    if (err instanceof ConflictError) {
        return c.json({ success: false, error: err.message, requestId }, { status: 409 });
    }
    if (err instanceof HTTPException) {
        return c.json({ success: false, error: err.message, requestId }, { status: err.status });
    }
    if (err.name === "ZodError") {
        return c.json({ success: false, error: "参数校验失败", details: JSON.parse(err.message), requestId }, { status: 400 });
    }
    console.error(`❌ [${requestId}] 服务器内部错误`, err);
    return c.json({ success: false, error: "服务器内部错误", requestId }, { status: 500 });
}