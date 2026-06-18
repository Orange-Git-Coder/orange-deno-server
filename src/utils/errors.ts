/**
 * 统一错误体系
 *
 * 错误码规范：
 *   0     - 成功
 *   400   - 参数校验失败
 *   401   - 未认证 / Token 无效
 *   403   - 权限不足
 *   404   - 资源未找到
 *   409   - 数据冲突
 *   429   - 请求频率超限
 *   500   - 服务器内部错误
 *   5001  - 数据库操作失败
 *
 * 使用方式：
 *   throw new ValidationError("用户名不能为空");
 *   throw new AuthError("Token 已过期");
 *   throw new BusinessError("余额不足");
 *   throw new AppError("自定义错误", 400, 1001);
 */

// ========== 错误码常量 ==========

export const ErrorCode = {
    SUCCESS: 0,
    VALIDATION: 400,
    UNAUTHORIZED: 401,
    PERMISSION: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    RATE_LIMIT: 429,
    INTERNAL: 500,
    DATABASE: 5001,
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];

// ========== 错误基类 ==========

/**
 * 应用基础错误类
 * 所有自定义错误应继承此类
 */
export class AppError extends Error {
    /** HTTP 状态码 */
    readonly statusCode: number;
    /** 业务错误码 */
    readonly errorCode: number;
    /** 时间戳（用于排错） */
    readonly timestamp: string;

    constructor(message: string, statusCode = 500, errorCode = -1) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.errorCode = errorCode;
        this.timestamp = new Date().toISOString();
    }

    /** 转为 JSON 响应格式（用于 controller catch 块） */
    toJSON() {
        return {
            code: this.errorCode,
            message: this.message,
            data: null,
            timestamp: this.timestamp,
        };
    }
}

// ========== 具体错误类 ==========

/** 400 - 参数校验错误 */
export class ValidationError extends AppError {
    constructor(message = "参数校验失败") {
        super(message, 400, ErrorCode.VALIDATION);
        this.name = "ValidationError";
    }
}

/** 401 - 认证错误（未登录 / Token 无效 / Token 黑名单） */
export class AuthError extends AppError {
    constructor(message = "未授权访问，请先登录") {
        super(message, 401, ErrorCode.UNAUTHORIZED);
        this.name = "AuthError";
    }
}

/** 403 - 权限不足 */
export class PermissionError extends AppError {
    constructor(message = "权限不足") {
        super(message, 403, ErrorCode.PERMISSION);
        this.name = "PermissionError";
    }
}

/** 404 - 资源未找到 */
export class NotFoundError extends AppError {
    constructor(message = "资源未找到") {
        super(message, 404, ErrorCode.NOT_FOUND);
        this.name = "NotFoundError";
    }
}

/** 409 - 数据冲突（如唯一键重复） */
export class ConflictError extends AppError {
    constructor(message = "数据冲突") {
        super(message, 409, ErrorCode.CONFLICT);
        this.name = "ConflictError";
    }
}

/** 429 - 请求频率超限 */
export class RateLimitError extends AppError {
    constructor(remainingSeconds: number) {
        super(
            `请求过于频繁，请在 ${remainingSeconds} 秒后重试`,
            429,
            ErrorCode.RATE_LIMIT,
        );
        this.name = "RateLimitError";
    }
}

/** 5001 - 数据库操作错误 */
export class DatabaseError extends AppError {
    constructor(message = "数据库操作失败") {
        super(message, 500, ErrorCode.DATABASE);
        this.name = "DatabaseError";
    }
}

/** 500 - 业务逻辑错误（通用） */
export class BusinessError extends AppError {
    constructor(message: string, statusCode = 400, errorCode = -1) {
        super(message, statusCode, errorCode);
        this.name = "BusinessError";
    }
}

// ========== 兼容旧版 alias（渐进式迁移） ==========

/** @deprecated 使用 AuthError 代替 */
export const UnauthorizedError = AuthError;
