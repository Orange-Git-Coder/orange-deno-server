/**
 * 自定义错误类模块
 * 提供统一的错误处理机制
 */

/**
 * 应用基础错误类
 * 所有自定义错误应继承此类
 */
export class AppError extends Error {
    /** HTTP 状态码 */
    public statusCode: number;
    /** 错误码 */
    public errorCode: number;

    /**
     * @param message - 错误消息
     * @param statusCode - HTTP 状态码，默认 500
     * @param errorCode - 业务错误码，默认 -1
     */
    constructor(message: string, statusCode = 500, errorCode = -1) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.errorCode = errorCode;
    }
}

/**
 * 404 未找到错误
 */
export class NotFoundError extends AppError {
    constructor(message = "资源未找到") {
        super(message, 404, 404);
        this.name = "NotFoundError";
    }
}

/**
 * 400 参数校验错误
 */
export class ValidationError extends AppError {
    constructor(message = "参数校验失败") {
        super(message, 400, 400);
        this.name = "ValidationError";
    }
}

/**
 * 401 未授权错误
 */
export class UnauthorizedError extends AppError {
    constructor(message = "未授权访问") {
        super(message, 401, 401);
        this.name = "UnauthorizedError";
    }
}

/**
 * 409 冲突错误（如重复数据）
 */
export class ConflictError extends AppError {
    constructor(message = "数据冲突") {
        super(message, 409, 409);
        this.name = "ConflictError";
    }
}

/**
 * 数据库相关错误
 */
export class DatabaseError extends AppError {
    constructor(message = "数据库操作失败") {
        super(message, 500, 5001);
        this.name = "DatabaseError";
    }
}
