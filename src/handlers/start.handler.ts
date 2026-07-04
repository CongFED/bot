import TelegramBot from "node-telegram-bot-api";
import { logger } from "../utils/logger";

/**
 * Start Handler — Xử lý lệnh /start.
 * Đây là handler mẫu, thêm các handler khác tương tự.
 */
export function registerStartHandler(bot: TelegramBot): void {
  bot.onText(/\/start/, async (msg) => {
    const chatId = msg.chat.id;
    const username = msg.from?.username || "bạn";

    logger.info(`/start command from @${username} (chatId: ${chatId})`);

    // TODO: Gọi UserService để đăng ký user
    // TODO: Gửi message chào mừng

    await bot.sendMessage(chatId, `👋 Xin chào @${username}! Bot đang hoạt động.`);
  });

  logger.info("✅ Registered: /start handler");
}
