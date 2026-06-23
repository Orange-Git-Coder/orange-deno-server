/**
 * MongoDB 集合注册中心（Barrel 入口）
 *
 * 新增 Collection 步骤：
 *   ① 新建 src/database/mongodb/collections/{name}.ts
 *   ② 在下方 import 和 collectionInitializers 中追加一行
 */
import type { Db } from "mongodb";
import { logger } from "../../utils/logger.ts";

import { ensureUserIndexes } from "./collections/user.ts";
// import { ensureXxxIndexes } from "./collections/xxx.ts";

export { getUserCollection, type UserDocument } from "./collections/user.ts";

/** 集合初始化注册表 */
const collectionInitializers: Array<(db: Db) => Promise<void>> = [
    ensureUserIndexes,
    // ensureXxxIndexes,
];

/** 批量执行所有集合索引创建 */
export const syncMongoCollections = async (db: Db): Promise<void> => {
    for (const init of collectionInitializers) {
        await init(db);
    }
    logger.info(`✅ 所有 MongoDB 集合索引已就绪（共 ${collectionInitializers.length} 个）`);
};
