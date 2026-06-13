// ============================================================
// TypeScript 类型定义
// 集中管理项目中所有接口和类型，供各层引用
// ============================================================

// ---- 通用响应格式 ----

/** API 统一响应结构 */
export interface api_response<T = unknown> {
    code: number;       // HTTP 状态码
    message: string;    // 响应消息
    data: T | null;     // 响应数据，失败时为 null
    timestamp: string;  // 响应时间戳
}

// ---- Todo 待办事项类型 ----

/** 待办事项实体 */
export interface todo {
    id: string;
    title: string;
    description: string | null;
    completed: boolean;
    created_at: string;
    updated_at: string;
}

/** 创建待办事项的请求参数 */
export interface create_todo_input {
    title: string;              // 必填
    description?: string;       // 可选
}

/** 更新待办事项的请求参数（所有字段可选，只更新传入的字段） */
export interface update_todo_input {
    title?: string;
    description?: string;
    completed?: boolean;
}