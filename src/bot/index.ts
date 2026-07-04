import TelegramBot from "node-telegram-bot-api";
import { env } from "../config/env";
import { logger } from "../utils/logger";
import { registerAllHandlers } from "../handlers";

/**
 * Khởi tạo và cấu hình Telegram Bot instance.
 */
export function createBot(): TelegramBot {
  const bot = new TelegramBot(env.TELEGRAM_BOT_TOKEN, {
    polling: true,
  });

  // Đăng ký tất cả handlers
  registerAllHandlers(bot);

  // Global error handler
  bot.on("polling_error", (error) => {
    logger.error("Polling error:", error);
  });

  bot.on("error", (error) => {
    logger.error("Bot error:", error);
  });

  logger.info("🤖 Telegram Bot initialized (polling mode)");

  return bot;
}
