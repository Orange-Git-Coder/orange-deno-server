/**
 * orange-deno-server 应用入口
 * 基于 Deno + Hono 的 Web 服务框架
 */

import { logger } from "./src/core/logger.ts";
import { printConfig } from "./src/config/index.ts";
import { init } from "./src/core/app.ts";

/**
 * 应用启动函数
 * 打印横幅、配置信息，然后初始化并启动服务
 */
const bootstrap = async (): Promise<void> => {
  // ============ 打印启动横幅 ============
  console.log("");
  console.log("╔══════════════════════════════════════════╗");
  console.log("║       🍊 orange-deno-server              ║");
  console.log("║       Deno + Hono Web 服务框架            ║");
  console.log("╚══════════════════════════════════════════╝");
  console.log("");

  // ============ 打印配置信息 ============
  printConfig();
  console.log("");

  // ============ 启动应用 ============
  logger.info("🚀 正在启动应用服务...");
  await init();

  // ============ 优雅关闭处理 ============
  const gracefulShutdown = async (): Promise<void> => {
    logger.info("🛑 收到退出信号，正在优雅关闭...");
    const { dbClient } = await import("./src/database/client.ts");
    if (dbClient.isConnected()) {
      await dbClient.close();
    }
    logger.info("👋 应用已安全退出");
    Deno.exit(0);
  };

  // 监听退出信号
  Deno.addSignalListener("SIGINT", gracefulShutdown);
  Deno.addSignalListener("SIGTERM", gracefulShutdown);
};

// ============ 启动 ============
bootstrap();