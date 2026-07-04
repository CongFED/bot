import TelegramBot from "node-telegram-bot-api";
import { logMessage } from "../services/message.service";
import { logger } from "../utils/logger";
import { MessageParserManager } from "../parsers/message-parser.manager";
import { CustomerService } from "../services/customer.service";
import { SessionManager } from "../services/session.manager";

const parserManager = new MessageParserManager();
const customerService = new CustomerService();
const sessionManager = SessionManager.getInstance();

/**
 * Message Handler — Đọc và log TẤT CẢ tin nhắn trong group/private.
 *
 * Lắng nghe event "message" để bắt mọi loại tin nhắn:
 * text, photo, video, document, sticker, voice, audio, contact,
 * location, poll, dice, new_chat_members, left_chat_member, v.v.
 *
 * Quan trọng: Bot phải tắt Privacy Mode (qua @BotFather → /setprivacy → Disable)
 * để có thể đọc TẤT CẢ message trong group, không chỉ commands.
 */
export function registerMessageHandler(bot: TelegramBot): void {
  // Lắng nghe TẤT CẢ message (bao gồm text, photo, caption, v.v.)
  bot.on("message", async (msg: TelegramBot.Message) => {
    // Log toàn bộ tin nhắn ra console
    logMessage(msg);

    // Bỏ qua tin nhắn ảnh vì photo.handler sẽ xử lý riêng (gồm cả parse và lưu)
    if (msg.photo && msg.photo.length > 0) {
      return;
    }

    const telegramId = msg.from?.id;
    const text = msg.text || "";

    if (!telegramId || !text) return;

    try {
      // 1. Parse thông tin từ tin nhắn text
      const parsedInfo = parserManager.parse(text);

      // Kiểm tra xem tin nhắn có chứa bất kỳ thông tin nào parse được không
      const hasAnyInfo = Object.values(parsedInfo).some((val) => val !== null);

      if (hasAnyInfo) {
        // 2. Validate bắt buộc: Phải có Họ tên (fullName) và CCCD (cccd)
        if (!parsedInfo.fullName || !parsedInfo.cccd) {
          logger.warn(`📝 [VALIDATION FAILED] Missing fullName or cccd from text message.`);
          await bot.sendMessage(
            msg.chat.id,
            "⚠️ Thiếu thông tin bắt buộc (Họ tên và CCCD).",
            { reply_to_message_id: msg.message_id }
          );
          return;
        }

        logger.info(`📝 [TEXT PARSED SUCCESS] Enforced validation passed. Saving Customer...`);
        
        // 3. Lưu hoặc cập nhật Customer
        const customer = await customerService.upsertCustomer(telegramId, parsedInfo);
        
        logger.info(`Customer auto-saved from text message. System ID: ${customer.id}`);

        // 4. Khởi tạo / Cập nhật Session
        sessionManager.createSession(
          msg.chat.id,
          telegramId,
          customer.id,
          customer.fullName,
          customer.cccd
        );

        // Trả lời phản hồi lại cho người dùng
        await bot.sendMessage(
          msg.chat.id,
          `✅ Đã lưu thành công.\n` +
          `- Họ tên: *${customer.fullName || "Chưa rõ tên"}*\n` +
          `- Số điện thoại: ${customer.phone || "Trống"}\n` +
          `- CCCD: ${customer.cccd || "Trống"}\n` +
          `- Email: ${customer.email || "Trống"}\n` +
          `- Địa chỉ hiện tại: ${customer.currentAddress || "Trống"}`,
          { parse_mode: "Markdown", reply_to_message_id: msg.message_id }
        );
      }
    } catch (error) {
      logger.error("❌ Error auto-saving customer from text message:", error);
    }
  });

  // Lắng nghe edited messages
  bot.on("edited_message", (msg: TelegramBot.Message) => {
    logger.info(`✏️ [EDITED MSG #${msg.message_id}]`);
    logMessage(msg);
  });

  // Lắng nghe channel posts (nếu bot được add vào channel)
  bot.on("channel_post", (msg: TelegramBot.Message) => {
    logger.info(`📢 [CHANNEL POST]`);
    logMessage(msg);
  });

  // Lắng nghe edited channel posts
  bot.on("edited_channel_post", (msg: TelegramBot.Message) => {
    logger.info(`✏️📢 [EDITED CHANNEL POST]`);
    logMessage(msg);
  });

  // Lắng nghe callback queries (khi user nhấn inline button)
  bot.on("callback_query", (query: TelegramBot.CallbackQuery) => {
    const user = query.from;
    logger.info(
      `🔘 [CALLBACK] from ${user.first_name} (@${user.username || "N/A"}) [id:${user.id}] — data: "${query.data}"`
    );
  });

  logger.info("✅ Registered: message handler (ALL message types)");
}
