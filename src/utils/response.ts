// ============================================================
// 工具函数：统一 JSON 响应构造
// 配合 types/index.ts 中的 api_response 接口使用
// ============================================================
import type { api_response } from "../types/index.ts";

/** 成功响应（200） */
export const success = <T>(data: T, message = "success"): api_response<T> => ({
    code: 200,
    message,
    data,
    timestamp: new Date().toISOString(),
});

/** 创建成功响应（201） */
export const created = <T>(data: T, message = "ok"): api_response<T> => ({
    code: 201,
    message,
    data,
    timestamp: new Date().toISOString(),
});

/** 失败响应（自定义状态码） */
export const fail = (code: number, message: string, data: unknown = null): api_response => ({
    code,
    message,
    data,
    timestamp: new Date().toISOString(),
});