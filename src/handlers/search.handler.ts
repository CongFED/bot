import TelegramBot from "node-telegram-bot-api";
import fs from "fs";
import { CustomerService } from "../services/customer.service";
import { LocalStorageService } from "../services/local-storage.service";
import { logger } from "../utils/logger";
import { env } from "../config/env";

const customerService = new CustomerService();
const storageService = new LocalStorageService();

/**
 * Search Handler — Xử lý lệnh /search để tìm kiếm thông tin khách hàng và gửi ảnh.
 */
export function registerSearchHandler(bot: TelegramBot): void {
  // Lắng nghe lệnh /search
  bot.onText(/\/search(?:\s+(.+))?/, async (msg, match) => {
    const chatId = msg.chat.id;
    const telegramId = msg.from?.id;
    const queryText = match?.[1]?.trim();

    logger.info(`🔍 [SEARCH COMMAND] from chat ${chatId} by User ID: ${telegramId}. Query: "${queryText || ""}"`);

    // 1. Kiểm tra quyền truy cập thông qua whitelist admin
    if (!telegramId || !env.ADMIN_WHITELIST.includes(telegramId.toString())) {
      logger.warn(`🚫 Unauthorized search attempt blocked for Telegram User ID: ${telegramId || "unknown"}`);
      await bot.sendMessage(chatId, "🚫 Bạn không có quyền sử dụng lệnh tra cứu.");
      return;
    }

    // 2. Kiểm tra nếu không nhập tham số
    if (!queryText) {
      await bot.sendMessage(
        chatId,
        "⚠️ Cú pháp không hợp lệ. Vui lòng nhập:\n`/search <Tên khách hàng> <4 số cuối CCCD>`\n\nVí dụ: `/search Nguyễn Văn A 1234`",
        { parse_mode: "Markdown" }
      );
      return;
    }

    // 2. Parse tên và 4 số cuối CCCD từ queryText
    const matchParams = queryText.match(/^(.+)\s+(\d{4})$/);

    if (!matchParams) {
      await bot.sendMessage(
        chatId,
        "⚠️ Cú pháp không hợp lệ. Vui lòng nhập tên khách hàng kèm theo 4 số cuối CCCD ở cuối chuỗi.\n\nVí dụ: `/search Nguyễn Văn A 1234`",
        { parse_mode: "Markdown" }
      );
      return;
    }

    const fullnameQuery = matchParams[1].trim();
    const cccdSuffix = matchParams[2].trim();

    try {
      // 3. Thực hiện truy vấn tìm kiếm
      const customers = await customerService.searchCustomer(fullnameQuery, cccdSuffix);

      // 4. Nếu không tìm thấy, trả về "Không tìm thấy."
      if (!customers || customers.length === 0) {
        await bot.sendMessage(chatId, "Không tìm thấy.");
        return;
      }

      // Xử lý kết quả tìm kiếm
      for (const customer of customers) {
        // 5. Chuẩn bị message thông tin chi tiết
        const responseText = 
          `🔍 **Thông tin khách hàng tìm thấy:**\n\n` +
          `• Tên: **${customer.fullName || "Trống"}**\n` +
          `• CCCD: \`${customer.cccd || "Trống"}\`\n` +
          `• CMND: ${customer.cmnd || "Trống"}\n` +
          `• Số điện thoại: ${customer.phone || "Trống"}\n` +
          `• Email: ${customer.email || "Trống"}\n` +
          `• Địa chỉ thường trú: ${customer.permanentAddress || "Trống"}\n` +
          `• Địa chỉ hiện tại: ${customer.currentAddress || "Trống"}\n` +
          `• Tên công ty: ${customer.companyName || "Trống"}\n` +
          `• Địa chỉ công ty: ${customer.companyAddress || "Trống"}\n` +
          `• Chức vụ: ${customer.position || "Trống"}\n` +
          `• Thu nhập: ${customer.income || "Trống"}\n` +
          `• Họ tên mẹ: ${customer.motherName || "Trống"}\n\n` +
          `👥 **Người tham chiếu 1:**\n` +
          `• Họ tên: ${customer.reference1Name || "Trống"}\n` +
          `• Quan hệ: ${customer.reference1Relationship || "Trống"}\n` +
          `• SĐT: ${customer.reference1Phone || "Trống"}\n\n` +
          `👥 **Người tham chiếu 2:**\n` +
          `• Họ tên: ${customer.reference2Name || "Trống"}\n` +
          `• Quan hệ: ${customer.reference2Relationship || "Trống"}\n` +
          `• SĐT: ${customer.reference2Phone || "Trống"}`;

        await bot.sendMessage(chatId, responseText, { parse_mode: "Markdown" });

        // 6. Nếu khách hàng có ảnh/tài liệu, gửi toàn bộ tệp tin cục bộ từ VPS
        if (customer.images && customer.images.length > 0) {
          logger.info(`Đang gửi ${customer.images.length} tệp tin cho khách hàng ID: ${customer.id}`);
          
          // Phân loại: PDF gửi qua sendDocument, Ảnh gửi qua sendPhoto/sendMediaGroup
          const pdfFiles = customer.images.filter(img => img.mimeType === "application/pdf" || img.fileName.endsWith(".pdf"));
          const photoFiles = customer.images.filter(img => img.mimeType !== "application/pdf" && !img.fileName.endsWith(".pdf"));

          // 6.1 Gửi các file PDF bằng sendDocument
          for (const pdf of pdfFiles) {
            const absolutePath = storageService.getImagePath(pdf.filePath);
            if (fs.existsSync(absolutePath)) {
              await bot.sendDocument(chatId, fs.createReadStream(absolutePath), {
                caption: `Tài liệu PDF: ${pdf.fileName}`,
              });
            } else {
              logger.warn(`Không tìm thấy file PDF cục bộ tại: ${absolutePath}`);
            }
          }

          // 6.2 Gửi các hình ảnh (jpg, png)
          if (photoFiles.length === 1) {
            const absolutePath = storageService.getImagePath(photoFiles[0].filePath);
            if (fs.existsSync(absolutePath)) {
              await bot.sendPhoto(chatId, fs.createReadStream(absolutePath), {
                caption: `Ảnh của khách hàng: ${customer.fullName || ""}`,
              });
            } else {
              logger.warn(`Không tìm thấy file ảnh cục bộ tại: ${absolutePath}`);
            }
          } else if (photoFiles.length > 1) {
            // Gửi album ảnh qua sendMediaGroup (tối đa 10 ảnh mỗi nhóm)
            const chunkSize = 10;
            for (let i = 0; i < photoFiles.length; i += chunkSize) {
              const chunk = photoFiles.slice(i, i + chunkSize);
              
              const mediaGroup: TelegramBot.InputMediaPhoto[] = [];
              for (const img of chunk) {
                const absolutePath = storageService.getImagePath(img.filePath);
                if (fs.existsSync(absolutePath)) {
                  mediaGroup.push({
                    type: "photo",
                    media: fs.createReadStream(absolutePath) as any,
                  });
                } else {
                  logger.warn(`Không tìm thấy file ảnh cục bộ tại: ${absolutePath}`);
                }
              }

              if (mediaGroup.length > 0) {
                await bot.sendMediaGroup(chatId, mediaGroup);
              }
            }
          }
        } else {
          await bot.sendMessage(chatId, "ℹ️ Khách hàng này chưa có tài liệu/hình ảnh lưu trữ trên hệ thống.");
        }
      }

    } catch (error) {
      logger.error("❌ Lỗi khi thực thi câu lệnh tìm kiếm:", error);
      await bot.sendMessage(chatId, "❌ Đã xảy ra lỗi hệ thống trong quá trình tìm kiếm.");
    }
  });

  logger.info("✅ Registered: /search command handler");
}
