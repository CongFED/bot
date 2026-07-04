import TelegramBot from "node-telegram-bot-api";
import { logger } from "../utils/logger";
import { CustomerService } from "./customer.service";
import { SessionManager } from "./session.manager";
import { MessageParserManager } from "../parsers/message-parser.manager";
import { getFreeDiskSpaceBytes } from "../utils/disk-space";
import { env } from "../config/env";

export interface MediaGroupItem {
  fileId: string;
  fileSize: number;
  message: TelegramBot.Message;
}

export class MediaGroupService {
  private static instance: MediaGroupService;
  private buffers: Map<string, MediaGroupItem[]> = new Map();
  private timers: Map<string, NodeJS.Timeout> = new Map();

  private customerService: CustomerService;
  private sessionManager: SessionManager;
  private parserManager: MessageParserManager;

  private constructor() {
    this.customerService = new CustomerService();
    this.sessionManager = SessionManager.getInstance();
    this.parserManager = new MessageParserManager();
  }

  public static getInstance(): MediaGroupService {
    if (!MediaGroupService.instance) {
      MediaGroupService.instance = new MediaGroupService();
    }
    return MediaGroupService.instance;
  }

  /**
   * Đưa ảnh thuộc media_group_id vào buffer và debounce 2 giây
   */
  public handleMediaGroupItem(
    mediaGroupId: string,
    fileId: string,
    fileSize: number,
    message: TelegramBot.Message,
    bot: TelegramBot
  ): void {
    if (!this.buffers.has(mediaGroupId)) {
      this.buffers.set(mediaGroupId, []);
      logger.info(`[Media Group Started] ID: ${mediaGroupId}. Initializing buffer...`);
    }

    const buffer = this.buffers.get(mediaGroupId)!;
    buffer.push({ fileId, fileSize, message });

    // Reset timer debounce 2 giây
    if (this.timers.has(mediaGroupId)) {
      clearTimeout(this.timers.get(mediaGroupId)!);
    }

    const timer = setTimeout(async () => {
      await this.processMediaGroup(mediaGroupId, bot);
    }, 2000);

    this.timers.set(mediaGroupId, timer);
  }

  /**
   * Xử lý gom toàn bộ ảnh trong Media Group sau khi kết thúc debounce
   */
  private async processMediaGroup(mediaGroupId: string, bot: TelegramBot): Promise<void> {
    const items = this.buffers.get(mediaGroupId);
    this.buffers.delete(mediaGroupId);
    this.timers.delete(mediaGroupId);

    if (!items || items.length === 0) return;

    logger.info(`[Media Group Finished] ID: ${mediaGroupId}. Processing ${items.length} images...`);

    const firstMsg = items[0].message;
    const chatId = firstMsg.chat.id;
    const telegramUserId = firstMsg.from?.id;

    if (!telegramUserId) {
      logger.warn(`Media group has no sender. Skipping processing.`);
      return;
    }

    // 1. Tìm caption trong danh sách tin nhắn (thường caption chỉ ở 1 tin nhắn trong album)
    let caption = "";
    for (const item of items) {
      if (item.message.caption) {
        caption = item.message.caption;
        break;
      }
    }

    let customerId: number | null = null;
    let customerName = "Khách hàng";

    try {
      if (caption) {
        // TRƯỜNG HỢP A: Album có kèm caption mô tả khách hàng
        const parsedInfo = this.parserManager.parse(caption);
        
        // Validate bắt buộc
        if (!parsedInfo.fullName || !parsedInfo.cccd) {
          logger.warn(`[VALIDATION FAILED] Media group caption missing fullName or cccd.`);
          await bot.sendMessage(
            chatId,
            "⚠️ Thiếu thông tin bắt buộc (Họ tên và CCCD) trong phần mô tả album.",
            { reply_to_message_id: firstMsg.message_id }
          );
          return;
        }

        logger.info(`[Customer Created] Saving customer from media group caption...`);
        // Tạo / cập nhật Customer
        const customer = await this.customerService.upsertCustomer(telegramUserId, parsedInfo);
        customerId = customer.id;
        customerName = customer.fullName || "Khách hàng";

        // Khởi tạo/Cập nhật Session
        this.sessionManager.createSession(
          chatId,
          telegramUserId,
          customer.id,
          customer.fullName,
          customer.cccd
        );
      } else {
        // TRƯỜNG HỢP B: Album không có caption -> Sử dụng Session hiện tại
        const session = this.sessionManager.getSession(chatId, telegramUserId);

        if (!session) {
          logger.warn(`[NO SESSION] Media group has no caption and no active session for chat:${chatId} user:${telegramUserId}`);
          await bot.sendMessage(
            chatId,
            "⚠️ Không tìm thấy thông tin khách hàng.\nVui lòng gửi thông tin khách hàng trước khi gửi ảnh/album.",
            { reply_to_message_id: firstMsg.message_id }
          );
          return;
        }

        customerId = session.customerId;
        customerName = session.customerName || "Khách hàng";
        
        // Gia hạn session thêm 5 phút
        this.sessionManager.refreshSession(chatId, telegramUserId);
      }

      // 2. Tiến hành tải và lưu toàn bộ ảnh trong album
      let saveCount = 0;
      for (const item of items) {
        try {
          await this.customerService.saveCustomerImage(bot, customerId, item.fileId, item.fileSize);
          saveCount++;
        } catch (imgErr: any) {
          logger.error(`Error saving media group image fileId: ${item.fileId}:`, imgErr);
        }
      }

      logger.info(`[Image Saved] Successfully saved ${saveCount}/${items.length} images from Media Group ID: ${mediaGroupId}`);

      // 3. Phản hồi cho người dùng
      await bot.sendMessage(
        chatId,
        `✅ Đã tiếp nhận và lưu thành công ${saveCount} hình ảnh vào hồ sơ khách hàng: *${customerName}*`,
        { parse_mode: "Markdown", reply_to_message_id: firstMsg.message_id }
      );

      // 4. Kiểm tra dung lượng VPS
      await this.checkVPSDiskSpace(bot);

    } catch (error) {
      logger.error(`Error processing Media Group ID ${mediaGroupId}:`, error);
      await bot.sendMessage(
        chatId,
        "❌ Đã xảy ra lỗi hệ thống trong quá trình xử lý album ảnh.",
        { reply_to_message_id: firstMsg.message_id }
      );
    }
  }

  /**
   * Helper kiểm tra đĩa cứng VPS
   */
  private async checkVPSDiskSpace(bot: TelegramBot): Promise<void> {
    try {
      const freeSpaceBytes = await getFreeDiskSpaceBytes();
      const freeSpaceGB = freeSpaceBytes / (1024 * 1024 * 1024);
      
      if (freeSpaceGB < 5) {
        logger.error(`🚨 Cảnh báo khẩn cấp: Dung lượng ổ cứng máy chủ còn dưới 5GB (${freeSpaceGB.toFixed(2)} GB)!`);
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
        logger.warn(`⚠️ Cảnh báo: Dung lượng đĩa trống trên máy chủ còn thấp dưới 10GB (${freeSpaceGB.toFixed(2)} GB).`);
      }
    } catch (diskErr) {
      logger.error("Lỗi khi kiểm tra dung lượng ổ đĩa:", diskErr);
    }
  }
}
