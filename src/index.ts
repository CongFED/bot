import { validateEnv } from "./config/env";
import { connectDatabase, disconnectDatabase } from "./database/prisma";
import { createBot } from "./bot";
import { logger } from "./utils/logger";

/**
 * Entry point — Khởi động Telegram Bot.
 */
async function main(): Promise<void> {
  try {
    // 1. Validate environment variables
    validateEnv();
    logger.info("✅ Environment validated");

    // 2. Connect to database
    await connectDatabase();

    // 3. Start bot
    const bot = createBot();

    logger.info("🚀 Bot is running...");

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      logger.info(`\n${signal} received. Shutting down gracefully...`);
      bot.stopPolling();
      await disconnectDatabase();
      process.exit(0);
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    logger.error("❌ Failed to start bot:", error);
    process.exit(1);
  }
}

main();
