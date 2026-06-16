/**
 * 日志工具模块
 * 提供统一的日志输出，包含时间戳和日志级别
 * WARN/ERROR 级别输出到 stderr，INFO/DEBUG 输出到 stdout
 */

/**
 * 日志级别枚举
 */
export enum LogLevel {
    DEBUG = "DEBUG",
    INFO = "INFO",
    WARN = "WARN",
    ERROR = "ERROR",
}

/**
 * 格式化当前时间戳
 * @returns 格式化后的时间字符串
 */
const timestamp = (): string => {
    const now = new Date();
    const pad = (n: number): string => n.toString().padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
};

/**
 * 输出日志信息
 * WARN/ERROR 使用 console.error 输出到 stderr
 * INFO/DEBUG 使用 console.log 输出到 stdout
 * @param level - 日志级别
 * @param message - 日志内容
 * @param data - 可选的附加数据
 */
const log = (level: LogLevel, message: string, data?: unknown): void => {
    const prefix = `[${timestamp()}] [${level}]`;
    const output = level === LogLevel.WARN || level === LogLevel.ERROR
        ? console.error
        : console.log;
    if (data !== undefined) {
        output(`${prefix} ${message}`, data);
    } else {
        output(`${prefix} ${message}`);
    }
};

/**
 * Logger 对象，提供各种级别的日志方法
 */
export const logger = {
    /** 输出调试信息 */
    debug: (message: string, data?: unknown): void =>
        log(LogLevel.DEBUG, message, data),

    /** 输出一般信息 */
    info: (message: string, data?: unknown): void =>
        log(LogLevel.INFO, message, data),

    /** 输出警告信息 */
    warn: (message: string, data?: unknown): void =>
        log(LogLevel.WARN, message, data),

    /** 输出错误信息 */
    error: (message: string, data?: unknown): void =>
        log(LogLevel.ERROR, message, data),
};