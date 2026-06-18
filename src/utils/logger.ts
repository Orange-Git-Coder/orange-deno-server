/**
 * 应用日志模块
 * 支持控制台 + 文件输出，按日轮转，可选 JSON 格式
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
    debug: "\x1b[36m", // cyan
    info: "\x1b[32m", // green
    warn: "\x1b[33m", // yellow
    error: "\x1b[31m", // red
};
const RESET = "\x1b[0m";

/** 日志文件写入流 */
let logFile: Deno.FsFile | null = null;
let currentLogDate = "";

/** 获取当日日志文件路径 */
const getLogPath = (): string => {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);
    return `logs/${dateStr}.log`;
};

/** 确保日志目录存在 */
const ensureLogDir = async (): Promise<void> => {
    try {
        await Deno.mkdir("logs", { recursive: true });
    } catch {
        // 目录已存在
    }
};

/** 打开/轮转日志文件 */
const rotateFile = async (): Promise<void> => {
    const dateStr = new Date().toISOString().slice(0, 10);
    if (dateStr === currentLogDate && logFile) return;

    // 关闭旧文件
    if (logFile) {
        try {
            logFile.close();
        } catch { /* ignore */ }
    }

    await ensureLogDir();
    logFile = await Deno.open(getLogPath(), {
        append: true,
        create: true,
        write: true,
    });
    currentLogDate = dateStr;
};

/** 格式化时间戳 */
const timestamp = (): string => {
    return new Date().toISOString().replace("T", " ").slice(0, 23);
};

/** 写入日志行 */
const writeLine = async (line: string): Promise<void> => {
    await rotateFile();
    if (logFile) {
        const encoder = new TextEncoder();
        await logFile.write(encoder.encode(line + "\n"));
    }
};

/** 结构化 JSON 日志 */
const jsonLog = async (
    level: LogLevel,
    message: string,
    requestId?: string,
): Promise<void> => {
    const entry = {
        time: new Date().toISOString(),
        level,
        message,
        requestId: requestId ?? "-",
    };
    await writeLine(JSON.stringify(entry));
};

/**
 * 将额外参数拼接到消息中（兼容旧式 logger.info("msg", obj) 调用）
 */
const formatArgs = (message: string, ...args: unknown[]): string => {
    if (args.length === 0) return message;
    const extras = args
        .map((a) => typeof a === "string" ? a : JSON.stringify(a))
        .join(" ");
    return `${message} ${extras}`;
};

/** 记录日志 */
const log = async (
    level: LogLevel,
    message: string,
    ...args: unknown[]
): Promise<void> => {
    const cfgLevel = config.log.level;
    if (LEVEL_RANK[level] < LEVEL_RANK[cfgLevel]) return;

    const fullMessage = formatArgs(message, ...args);
    const ts = timestamp();
    const color = COLORS[level];
    console.log(
        `${ts} ${color}[${level.toUpperCase()}]${RESET} ${fullMessage}`,
    );

    // 异步写文件，不阻塞请求
    jsonLog(level, fullMessage);
};

export const logger = {
    debug: (message: string, ...args: unknown[]) =>
        log("debug", message, ...args),
    info: (message: string, ...args: unknown[]) =>
        log("info", message, ...args),
    warn: (message: string, ...args: unknown[]) =>
        log("warn", message, ...args),
    error: (message: string, ...args: unknown[]) =>
        log("error", message, ...args),
};

/** 关闭日志文件（优雅关闭时调用） */
export const closeLogger = (): void => {
    if (logFile) {
        try {
            logFile.close();
        } catch { /* ignore */ }
        logFile = null;
    }
};
