// ============================================================
// 通用工具函数
// ============================================================

export function now(): string {
    return new Date().toISOString().slice(0, 19).replace("T", " ");
}

export function isNumeric(v: unknown): v is number {
    return typeof v === "number" || (typeof v === "string" && !isNaN(Number(v)));
}