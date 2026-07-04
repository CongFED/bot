import TelegramBot from "node-telegram-bot-api";
import { registerStartHandler } from "./start.handler";
import { registerPhotoHandler } from "./photo.handler";
import { registerSearchHandler } from "./search.handler";
import { registerMessageHandler } from "./message.handler";
import { logger } from "../utils/logger";

/**
 * Đăng ký tất cả handlers cho bot.
 * Thêm handler mới bằng cách import và gọi tại đây.
 *
 * Lưu ý: registerMessageHandler PHẢI được gọi sau các command handlers
 * để command handlers có cơ hội xử lý trước.
 */
export function registerAllHandlers(bot: TelegramBot): void {
  // Command handlers (đăng ký trước)
  registerStartHandler(bot);
  registerSearchHandler(bot);

  // Photo handlers (đăng ký xử lý hình ảnh)
  registerPhotoHandler(bot);

  // Message handler — bắt TẤT CẢ messages (đăng ký sau cùng)
  registerMessageHandler(bot);

  logger.info("✅ All handlers registered");
}
