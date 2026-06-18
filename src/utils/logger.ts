/**
 * 日志工具模块
 * 提供统一的日志输出，包含时间戳和日志级别
 * WARN/ERROR 级别输出到 stderr，INFO/DEBUG 输出到 stdout
 * 支持通过 config.log.level 过滤日志级别
 */

import { config } from "../config/index.ts";

/**
 * 日志级别枚举（数值越大越严重）
 */
export enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3,
}

/** 级别名称到枚举值的映射 */
const LEVEL_MAP: Record<string, LogLevel> = {
    "debug": LogLevel.DEBUG,
    "info": LogLevel.INFO,
    "warn": LogLevel.WARN,
    "error": LogLevel.ERROR,
};

/** 当前生效的最低日志级别 */
const getMinLevel = (): LogLevel => {
    return LEVEL_MAP[config.log.level] ?? LogLevel.INFO;
};

/**
 * 格式化当前时间戳
 */
const timestamp = (): string => {
    const now = new Date();
    const pad = (n: number): string => n.toString().padStart(2, "0");
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
};

/**
 * 输出日志信息
 * 低于当前配置级别的日志将被过滤
 */
const log = (level: LogLevel, levelName: string, message: string, data?: unknown): void => {
    if (level < getMinLevel()) return;

    const prefix = `[${timestamp()}] [${levelName}]`;
    const output = level >= LogLevel.WARN ? console.error : console.log;

    if (data !== undefined) {
        output(`${prefix} ${message}`, data);
    } else {
        output(`${prefix} ${message}`);
    }
};

/**
 * Logger 对象
 */
export const logger = {
    debug: (message: string, data?: unknown): void =>
        log(LogLevel.DEBUG, "DEBUG", message, data),

    info: (message: string, data?: unknown): void =>
        log(LogLevel.INFO, "INFO", message, data),

    warn: (message: string, data?: unknown): void =>
        log(LogLevel.WARN, "WARN", message, data),

    error: (message: string, data?: unknown): void =>
        log(LogLevel.ERROR, "ERROR", message, data),
};