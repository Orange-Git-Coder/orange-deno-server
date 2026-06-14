// ============================================================
// 全局类型声明
// ============================================================

/** Hono Context 变量 */
declare module "hono" {
    interface ContextVariableMap {
        requestId: string;
        validatedBody: unknown;
        userId?: number;
    }
}