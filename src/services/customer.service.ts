import path from "path";
import { CustomerRepository } from "../repositories/customer.repository";
import { CustomerImageRepository } from "../repositories/customer-image.repository";
import { ParsedCustomerInfo } from "../parsers/types";
import { LocalStorageService } from "./local-storage.service";
import { CreateCustomerDTO } from "../dtos/customer.dto";
import { logger } from "../utils/logger";

export class CustomerService {
  private customerRepository: CustomerRepository;
  private storageService: LocalStorageService;

  constructor() {
    this.customerRepository = new CustomerRepository();
    this.storageService = new LocalStorageService();
  }

  /**
   * Tạo hoặc cập nhật thông tin Customer dựa trên thông tin đã trích xuất từ tin nhắn.
   */
  async upsertCustomer(telegramId: number | bigint, info: ParsedCustomerInfo) {
    const tId = BigInt(telegramId);
    logger.info(`Processing customer data. Telegram ID: ${tId.toString()}, CCCD: ${info.cccd || "N/A"}`);
    
    let existingCustomer = null;

    // 1. Nếu tin nhắn parse được CCCD, tìm theo CCCD trước
    if (info.cccd) {
      existingCustomer = await this.customerRepository.findByCccd(info.cccd);
      if (existingCustomer) {
        logger.info(`Found existing customer by CCCD: ${info.cccd}`);
      }
    }

    // Chuẩn bị thông tin lưu trữ động (chỉ update các trường có giá trị phi-null)
    const dataToSave: Partial<CreateCustomerDTO> = {};
    const keys = Object.keys(info) as (keyof ParsedCustomerInfo)[];
    for (const key of keys) {
      if (info[key] !== null && info[key] !== undefined) {
        (dataToSave as any)[key] = info[key];
      }
    }

    // 2. Thực hiện Update hoặc Insert
    if (existingCustomer) {
      // Cập nhật Customer hiện có và liên kết Telegram ID của nhân viên nhập liệu mới nhất
      return this.customerRepository.update(existingCustomer.id, {
        ...dataToSave,
        telegramId: tId,
      });
    } else {
      // Tạo mới Customer
      return this.customerRepository.create({
        ...dataToSave,
        telegramId: tId,
      });
    }
  }

  /**
   * Lấy Customer theo Telegram ID
   */
  async getCustomerByTelegramId(telegramId: number | bigint) {
    return this.customerRepository.findByTelegramId(telegramId);
  }

  /**
   * Tìm kiếm khách hàng theo tên và 4 số cuối CCCD
   */
  async searchCustomer(name: string, suffix: string) {
    return this.customerRepository.searchByNameAndCccdSuffix(name, suffix);
  }

  /**
   * Xóa khách hàng khỏi database và dọn dẹp toàn bộ thư mục hình ảnh của họ trên VPS.
   */
  async deleteCustomer(id: number) {
    logger.info(`Bắt đầu quy trình xóa khách hàng ID: ${id}`);
    
    // 1. Xóa thư mục ảnh cục bộ trước
    await this.storageService.deleteCustomerFolder(id);
    
    // 2. Xóa bản ghi trong database (ON DELETE CASCADE sẽ tự động xóa bảng CustomerImage liên kết)
    return this.customerRepository.delete(id);
  }

  /**
   * Tải ảnh từ Telegram API, lưu cục bộ lên ổ cứng và lưu metadata vào database
   */
  async saveCustomerImage(bot: any, customerId: number, fileId: string, fileSize: number): Promise<void> {
    logger.info(`[Image Process] Downloading and saving image for Customer ID: ${customerId}, File ID: ${fileId}`);
    
    // 1. Lấy thông tin file chi tiết để xác định extension
    const fileInfo = await bot.getFile(fileId);
    const filePathOnTelegram = fileInfo.file_path || "";
    const ext = path.extname(filePathOnTelegram).toLowerCase().replace(/^\./, "") || "jpg";

    const allowedExtensions = ["jpg", "jpeg", "png", "pdf"];
    if (!allowedExtensions.includes(ext)) {
      throw new Error(`Định dạng .${ext} không được hỗ trợ.`);
    }

    // 2. Download file từ Telegram API sang Buffer
    const fileStream = bot.getFileStream(fileId);
    const chunks: Buffer[] = [];
    for await (const chunk of fileStream) {
      chunks.push(chunk as Buffer);
    }
    const fileBuffer = Buffer.concat(chunks);

    if (!fileBuffer || fileBuffer.length === 0) {
      throw new Error("Downloaded empty file buffer from Telegram");
    }

    // 3. Lưu tệp tin cục bộ lên ổ cứng VPS
    const uploadResult = await this.storageService.saveTelegramImage(fileBuffer, customerId, ext);
    logger.info(`[Image Saved] Physical image saved at: ${uploadResult.absolutePath}`);

    // 4. Lưu metadata vào bảng CustomerImages
    const customerImageRepository = new CustomerImageRepository();
    await customerImageRepository.create({
      customerId,
      fileName: uploadResult.fileName,
      filePath: uploadResult.relativePath,
      mimeType: uploadResult.mimeType,
      fileSize: uploadResult.size,
    });
  }
}
