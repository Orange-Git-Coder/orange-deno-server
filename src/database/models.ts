/**
 * 数据库模型注册中心（Barrel 入口）
 *
 * 拆分原则：
 *   - 每个数据表一个独立文件 → src/database/models/{表名}.ts
 *   - 初始化函数集中在 modelInitializers 数组中，启动时批量执行
 *   - 所有 Model 类 + Attributes 接口统一在此 re-export
 *
 * 新增 Module 步骤：
 *   ① 新建 src/database/models/{新表}.ts（export Model + init 函数）
 *   ② 在下方的 import 和 modelInitializers 中追加一行即可
 *   ③ 业务模块 import { XxxModel } from "../../database/models.ts" 无需改动
 */

import { type Sequelize } from "sequelize";
import { logger } from "../utils/logger.ts";

// ========== 导入各 Model 文件 ==========
import { initUserModel } from "./models/user.ts";
// import { XxxModel, initXxxModel } from "./models/xxx.ts";   ← 新增 Model 示例

// ========== 统一重新导出（业务模块从这里 import）==========
export { UserModel } from "./models/user.ts";
export type { UserAttributes } from "./models/user.ts";
// export { XxxModel } from "./models/xxx.ts";                 ← 新增导出示例
// export type { XxxAttributes } from "./models/xxx.ts";

// ========== 模型初始化注册表 ==========
const modelInitializers: Array<(sequelize: Sequelize) => void> = [
    (s) => initUserModel(s),
    // (s) => initXxxModel(s),                                  ← 新增注册示例
];

/** 批量执行所有 Model 初始化 */
export const syncModels = async (sequelize: Sequelize): Promise<void> => {
    for (const init of modelInitializers) {
        init(sequelize);
    }
    logger.info(`✅ 所有模型已注册（共 ${modelInitializers.length} 个）`);
};
