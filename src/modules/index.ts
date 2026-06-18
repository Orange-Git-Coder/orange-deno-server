/**
 * 静态模块路由注册表
 * 在 deno compile 打包环境下，动态扫描 src/modules/ 无法工作，
 * 此文件将所有模块路由显式导入并注册，作为打包模式的回退方案。
 */
import { type Hono } from "hono";

import authRouter from "./auth/router.ts";
import systemRouter from "./system/router.ts";
import userRouter from "./user/router.ts";

export interface ModuleEntry {
    name: string;
    router: Hono;
}

/** 所有模块列表，添加新模块时在此数组中追加即可 */
export const moduleRegistries: ModuleEntry[] = [
    { name: "auth", router: authRouter },
    { name: "system", router: systemRouter },
    { name: "user", router: userRouter },
];
