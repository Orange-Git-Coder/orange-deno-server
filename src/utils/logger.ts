/**
 * 应用日志模块
 * 支持控制台彩色输出 + 文件 JSON 持久化 + 按日自动轮转
 *
 * 级别: debug < info < warn < error
 * 生产环境建议设为 "info" 或 "warn"
 *
 * 使用方式:
 *   import { logger } from "../utils/logger.ts";
 *   logger.info("用户登录", { username: "john" });
 *   logger.error("数据库连接失败", err);
 */
import { config } from "../config/index.ts";

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_RANK: Record<LogLevel, number> = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
};

const COLORS: Record<LogLevel, string> = {
    debug: "\x1b[36m",
    info: "\x1b[32m",
    warn: "\x1b[33m",
    error: "\x1b[31m",
};
const RESET = "\x1b[0m";
const encoder = new TextEncoder();

// ========== 文件输出 ==========

let logFile: Deno.FsFile | null = null;
let currentLogDate = "";

const getLogPath = (): string => {
    const dateStr = new Date().toISOString().slice(0, 10);
    return `logs/${dateStr}.log`;
};

const ensureLogDir = async (): Promise<void> => {
    try {
        await Deno.mkdir("logs", { recursive: true });
    } catch { /* 目录已存在 */ }
};

const rotateFile = async (): Promise<void> => {
    const dateStr = new Date().toISOString().slice(0, 10);
    if (dateStr === currentLogDate && logFile) return;
    if (logFile) {
        try {
            logFile.close();
        } catch { /* ignore */ }
    }
    await ensureLogDir();
    logFile = await Deno.open(getLogPath(), { append: true, create: true, write: true });
    currentLogDate = dateStr;
};

const writeLine = async (line: string): Promise<void> => {
    await rotateFile();
    if (logFile) {
        await logFile.write(encoder.encode(line + "\n"));
    }
};

// ========== 格式化 ==========

/** 格式化时间戳 */
const timestamp = (): string => new Date().toISOString().replace("T", " ").slice(0, 23);

/** 将额外参数合并到消息中 */
const formatArgs = (message: string, ...args: unknown[]): string => {
    if (args.length === 0) return message;
    const extras = args
        .map((a) =>
            a instanceof Error ? a.message : (typeof a === "string" ? a : JSON.stringify(a))
        )
        .join(" ");
    return `${message} ${extras}`;
};

/** 结构化 JSON 日志（文件） */
const jsonLog = async (
    level: LogLevel,
    message: string,
    requestId?: string,
    extra?: Record<string, unknown>,
): Promise<void> => {
    const entry: Record<string, unknown> = {
        time: new Date().toISOString(),
        level,
        message,
        requestId: requestId ?? "-",
    };
    if (extra) Object.assign(entry, extra);
    await writeLine(JSON.stringify(entry));
};

// ========== 核心 log 函数 ==========

const log = async (
    level: LogLevel,
    message: string,
    ...args: unknown[]
): Promise<void> => {
    const cfgLevel = config.log.level;
    if (LEVEL_RANK[level] < LEVEL_RANK[cfgLevel]) return;

    const requestContext = extractRequestContext(...args);
    const requestId = requestContext?.requestId;
    const extra = requestContext
        ? Object.fromEntries(
            Object.entries(requestContext).filter(([key]) => key !== "requestId"),
        )
        : undefined;
    const fullMessage = formatArgs(message, ...args);
    const ts = timestamp();
    const color = COLORS[level];

    // 控制台输出
    console.log(`${ts} ${color}[${level.toUpperCase()}]${RESET} ${fullMessage}`);

    // 异步写文件（不阻塞请求）
    jsonLog(level, fullMessage, requestId, extra).catch(() => {});
};

// ========== 请求日志（从 context 提取 requestId）==========

export interface RequestLogContext {
    requestId?: string;
    [key: string]: unknown;
}

const extractRequestContext = (
    ...args: unknown[]
): RequestLogContext | undefined => {
    for (const arg of args) {
        if (arg && typeof arg === "object" && "requestId" in arg) {
            return arg as RequestLogContext;
        }
    }
    return undefined;
};

// ========== 导出 ==========

const debug = (message: string, ...args: unknown[]) => log("debug", message, ...args);
const info = (message: string, ...args: unknown[]) => log("info", message, ...args);
const warn = (message: string, ...args: unknown[]) => log("warn", message, ...args);
const error = (message: string, ...args: unknown[]) => log("error", message, ...args);

export const logger = { debug, info, warn, error };

/** 关闭日志文件（优雅关闭时调用） */
export const closeLogger = (): void => {
    if (logFile) {
        try {
            logFile.close();
        } catch { /* ignore */ }
        logFile = null;
    }
};
