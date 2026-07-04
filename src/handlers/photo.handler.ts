import TelegramBot from "node-telegram-bot-api";
import { MessageParserManager } from "../parsers/message-parser.manager";
import { CustomerService } from "../services/customer.service";
import { SessionManager } from "../services/session.manager";
import { MediaGroupService } from "../services/media-group.service";
import { logger } from "../utils/logger";
import { env } from "../config/env";
import { getFreeDiskSpaceBytes } from "../utils/disk-space";

const parserManager = new MessageParserManager();
const customerService = new CustomerService();
const sessionManager = SessionManager.getInstance();
const mediaGroupService = MediaGroupService.getInstance();

/**
 * Handler xử lý khi nhận được ảnh từ Telegram.
 */
export function registerPhotoHandler(bot: TelegramBot): void {
  // Lắng nghe sự kiện "photo"
  bot.on("photo", async (msg: TelegramBot.Message) => {
    const telegramId = msg.from?.id;
    if (!telegramId) {
      logger.warn(`Received photo but message has no sender 'from'. Message ID: ${msg.message_id}`);
      return;
    }

    const caption = msg.caption || "";
    const mediaGroupId = msg.media_group_id;

    // 1. Lấy thông tin ảnh có độ phân giải cao nhất
    if (!msg.photo || msg.photo.length === 0) {
      logger.warn("No photo array found in message payload");
      return;
    }
    const bestPhoto = msg.photo[msg.photo.length - 1];
    const fileId = bestPhoto.file_id;
    const fileSize = bestPhoto.file_size || 0;

    // 2. Kiểm tra giới hạn dung lượng file từ thông tin Telegram (Tối đa 20MB)
    const maxSizeBytes = 20 * 1024 * 1024; // 20MB
    if (fileSize > maxSizeBytes) {
      logger.warn(`Từ chối file từ Telegram ID ${telegramId}: Dung lượng ${fileSize} bytes vượt quá 20MB.`);
      await bot.sendMessage(
        msg.chat.id,
        "❌ File ảnh quá lớn. Dung lượng tối đa cho phép là 20MB.",
        { reply_to_message_id: msg.message_id }
      );
      return;
    }

    // A. XỬ LÝ ALBUM (MEDIA GROUP)
    if (mediaGroupId) {
      logger.info(`📸 [ALBUM PHOTO RECEIVED] Media Group ID: ${mediaGroupId}. Forwarding to MediaGroupService...`);
      mediaGroupService.handleMediaGroupItem(mediaGroupId, fileId, fileSize, msg, bot);
      return;
    }

    // B. XỬ LÝ ẢNH ĐƠN (SINGLE PHOTO)
    logger.info(`📸 [SINGLE PHOTO RECEIVED] from Telegram ID: ${telegramId}. Caption: "${caption}"`);

    try {
      let customerId: number | null = null;
      let customerName = "Khách hàng";

      if (caption) {
        // TRƯỜNG HỢP 1: Có Caption -> Parse và validate
        const parsedInfo = parserManager.parse(caption);
        logger.info(`Parsed info: ${JSON.stringify(parsedInfo)}`);

        // Validate bắt buộc
        if (!parsedInfo.fullName || !parsedInfo.cccd) {
          logger.warn(`📸 [VALIDATION FAILED] Missing fullName or cccd in photo caption.`);
          await bot.sendMessage(
            msg.chat.id,
            "⚠️ Thiếu thông tin bắt buộc (Họ tên và CCCD) trong phần mô tả ảnh.",
            { reply_to_message_id: msg.message_id }
          );
          return;
        }

        // Lưu hoặc cập nhật Customer
        const customer = await customerService.upsertCustomer(telegramId, parsedInfo);
        customerId = customer.id;
        customerName = customer.fullName || "Khách hàng";
        logger.info(`Customer processed in DB. System ID: ${customer.id}`);

        // Khởi tạo / cập nhật Session
        sessionManager.createSession(
          msg.chat.id,
          telegramId,
          customer.id,
          customer.fullName,
          customer.cccd
        );
      } else {
        // TRƯỜNG HỢP 2: Không có Caption -> Sử dụng Session hiện tại
        const session = sessionManager.getSession(msg.chat.id, telegramId);

        if (!session) {
          logger.warn(`[NO SESSION] Single photo has no caption and no active session for chat:${msg.chat.id} user:${telegramId}`);
          await bot.sendMessage(
            msg.chat.id,
            "⚠️ Không tìm thấy thông tin khách hàng.\nVui lòng gửi thông tin khách hàng trước khi gửi ảnh.",
            { reply_to_message_id: msg.message_id }
          );
          return;
        }

        customerId = session.customerId;
        customerName = session.customerName || "Khách hàng";
        
        // Gia hạn session thêm 5 phút
        sessionManager.refreshSession(msg.chat.id, telegramId);
      }

      // 3. Tải và lưu tệp tin cục bộ lên ổ cứng & DB metadata
      await customerService.saveCustomerImage(bot, customerId, fileId, fileSize);

      // Gửi phản hồi lại cho người dùng
      await bot.sendMessage(
        msg.chat.id,
        `✅ Đã tiếp nhận và lưu hình ảnh thành công vào hồ sơ khách hàng: *${customerName}*`,
        { parse_mode: "Markdown", reply_to_message_id: msg.message_id }
      );

      // 4. Kiểm tra dung lượng đĩa trống VPS/Máy chủ
      await checkVPSDiskSpace(bot);

    } catch (error) {
      logger.error("❌ Error processing Telegram photo payload:", error);
      await bot.sendMessage(
        msg.chat.id,
        "❌ Đã xảy ra lỗi khi xử lý hình ảnh của bạn. Vui lòng thử lại sau.",
        { reply_to_message_id: msg.message_id }
      );
    }
  });

  logger.info("✅ Registered: /photo image handler");
}

/**
 * Helper kiểm tra đĩa cứng VPS
 */
async function checkVPSDiskSpace(bot: TelegramBot): Promise<void> {
  try {
    const freeSpaceBytes = await getFreeDiskSpaceBytes();
    const freeSpaceGB = freeSpaceBytes / (1024 * 1024 * 1024);
    
    if (freeSpaceGB < 5) {
      logger.error(`🚨 Cảnh báo khẩn cấp: Dung lượng ổ cứng máy chủ còn dưới 5GB (${freeSpaceGB.toFixed(2)} GB còn lại)!`);
      for (const adminId of env.ADMIN_WHITELIST) {
        try {
          await bot.sendMessage(
            adminId,
            `🚨 **CẢNH BÁO HỆ THỐNG** 🚨\nỔ cứng máy chủ sắp đầy, cần nâng cấp dung lượng.\nDung lượng trống còn lại: *${freeSpaceGB.toFixed(2)} GB*`,
            { parse_mode: "Markdown" }
          );
        } catch (adminSendError) {
          logger.error(`Không thể gửi cảnh báo đĩa đầy tới Admin ID: ${adminId}`, adminSendError);
        }
      }
    } else if (freeSpaceGB < 10) {
      logger.warn(`⚠️ Cảnh báo: Dung lượng đĩa trống trên máy chủ còn thấp dưới 10GB (${freeSpaceGB.toFixed(2)} GB còn lại).`);
    }
  } catch (diskErr) {
    logger.error("Lỗi khi kiểm tra dung lượng ổ đĩa:", diskErr);
  }
}
