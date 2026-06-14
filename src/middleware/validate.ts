// ============================================================
// Zod 校验中间件
// ============================================================
import type { MiddlewareHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ZodSchema } from "zod";

// deno-lint-ignore no-explicit-any
export function validateJson(schema: ZodSchema): MiddlewareHandler<any, any, any> {
    return async (c, next) => {
        const raw = await c.req.json();
        const result = schema.safeParse(raw);
        if (!result.success) {
            const errors = result.error.issues.map((i) => ({
                field: i.path.join("."),
                message: i.message,
            }));
            throw new HTTPException(400, { message: JSON.stringify(errors) });
        }
        // deno-lint-ignore no-explicit-any
        c.set("validatedBody" as any, result.data);
        await next();
    };
}