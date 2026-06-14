// ============================================================
// 用户模块 - 类型 + Zod 校验
// ============================================================
import { z } from "zod";

export const createUserSchema = z.object({
    name: z.string().min(1).max(100),
    email: z.string().email(),
});

export const updateUserSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    email: z.string().email().optional(),
}).refine((d) => d.name !== undefined || d.email !== undefined, {
    message: "至少需要一个字段",
});

export type CreateUserBody = z.infer<typeof createUserSchema>;
export type UpdateUserBody = z.infer<typeof updateUserSchema>;

export interface User {
    id: number;
    name: string;
    email: string;
    createdAt: string;
    updatedAt: string;
}