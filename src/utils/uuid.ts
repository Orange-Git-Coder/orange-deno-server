// ============================================================
// 工具函数：ID 生成 & 时间戳
// ============================================================

/** 生成 UUID（基于 crypto.randomUUID） */
export const generate_id = (): string => {
    return crypto.randomUUID();
};

/** 获取当前 ISO 时间字符串 */
export const now = (): string => {
    return new Date().toISOString();
};