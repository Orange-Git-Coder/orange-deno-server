/**
 * 统一响应工具模块
 * 提供标准的 API 响应格式 + 轻量格式化辅助函数
 */
import { type ZodError } from "zod";

/**
 * API 响应数据结构
 */
export interface ApiResponse<T = unknown> {
    /** 状态码，0 表示成功 */
    code: number;
    /** 响应消息 */
    message: string;
    /** 响应数据 */
    data: T | null;
    /** 时间戳 */
    timestamp: string;
}

// ========== 轻量辅助函数（消除代码重复） ==========

/** ISO 时间戳快捷方式 */
export const ts = (): string => new Date().toISOString();

/** 从 unknown 错误中提取可读消息 */
export const errMsg = (err: unknown, fallback = "未知错误"): string => {
    if (err instanceof Error) return err.message || err.constructor.name;
    if (typeof err === "string") return err;
    return fallback;
};

/** 格式化 Zod 校验错误为分号分隔的消息字符串 */
export const zodMsg = (err: ZodError): string => err.errors.map((e) => e.message).join("; ");

// ========== 响应工厂 ==========

/**
 * 创建标准成功响应
 * @param data - 返回的数据
 * @param message - 成功消息，默认为 "操作成功"
 * @returns 格式化的响应对象
 */
export const success = <T>(data: T, message = "操作成功"): ApiResponse<T> => ({
    code: 0,
    message,
    data,
    timestamp: ts(),
});

/**
 * 创建标准失败响应
 * @param message - 错误消息
 * @param code - 错误码，默认为 -1
 * @returns 格式化的响应对象
 */
export const fail = (message: string, code = -1): ApiResponse<null> => ({
    code,
    message,
    data: null,
    timestamp: ts(),
});

/**
 * 创建标准错误响应（用于异常处理）
 * @param message - 错误消息
 * @param code - 错误码，默认 500
 * @returns 格式化的响应对象
 */
export const error = (message: string, code = 500): ApiResponse<null> => ({
    code,
    message: `服务器错误: ${message}`,
    data: null,
    timestamp: ts(),
});
