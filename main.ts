/**
 * orange-deno-server 应用入口
 * 基于 Deno + Hono 的 Web 服务框架
 */

import { logger } from "./src/utils/logger.ts";
import { printConfig } from "./src/config/index.ts";
import { init } from "./src/core/app.ts";

const bootstrap = async (): Promise<void> => {
  console.log("");
  console.log("╔══════════════════════════════════════════╗");
  console.log("║       🍊 orange-deno-server              ║");
  console.log("║       Deno + Hono Web 服务框架            ║");
  console.log("╚══════════════════════════════════════════╝");
  console.log("");

  printConfig();
  console.log("");

  logger.info("🚀 正在启动应用服务...");
  await init();

  const gracefulShutdown = async (): Promise<void> => {
    logger.info("🛑 收到退出信号，正在优雅关闭...");
    const { dbClient } = await import("./src/database/client.ts");
    if (dbClient.isConnected()) {
      await dbClient.close();
    }
    logger.info("👋 应用已安全退出");
    Deno.exit(0);
  };

  Deno.addSignalListener("SIGINT", gracefulShutdown);
  Deno.addSignalListener("SIGTERM", gracefulShutdown);
};

bootstrap();