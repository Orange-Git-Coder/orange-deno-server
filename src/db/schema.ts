// 数据库表定义（Drizzle ORM Schema）
// 使用 sqliteTable 定义 SQLite 表结构，字段类型自动映射到 TypeScript 类型
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

// todos 表 - 待办事项
export const todos = sqliteTable("todos", {
    id: text("id").primaryKey(), // UUID 主键
    title: text("title").notNull(), // 标题（必填）
    description: text("description"), // 描述（可选）
    completed: integer("completed", { mode: "boolean" }).notNull().default(false), // 是否完成
    created_at: text("created_at").notNull(), // 创建时间 ISO 字符串
    updated_at: text("updated_at").notNull(), // 更新时间 ISO 字符串
});