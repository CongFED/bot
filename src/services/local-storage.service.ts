import fs from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { env } from "../config/env";
import { logger } from "../utils/logger";

export interface LocalStorageUploadResult {
  fileName: string;
  relativePath: string;
  absolutePath: string;
  size: number;
  mimeType: string;
}

export class LocalStorageService {
  private baseDir: string;

  constructor() {
    // Thư mục gốc lưu trữ, mặc định là "uploads/customers" ngoài code
    this.baseDir = path.resolve(process.cwd(), env.IMAGE_BASE_PATH);
  }

  /**
   * Tạo thư mục cho khách hàng nếu chưa tồn tại
   */
  async createCustomerFolder(customerId: number): Promise<string> {
    const customerDir = path.join(this.baseDir, customerId.toString());
    await fs.mkdir(customerDir, { recursive: true });
    return customerDir;
  }

  /**
   * Lưu ảnh từ Telegram (dạng Buffer) vào thư mục cục bộ của khách hàng.
   * Tên file được sinh bằng UUID.
   */
  async saveTelegramImage(
    fileBuffer: Buffer,
    customerId: number,
    originalExtension: string
  ): Promise<LocalStorageUploadResult> {
    const ext = originalExtension.toLowerCase().replace(/^\./, "");
    
    // Validate định dạng ảnh và tài liệu: chỉ cho phép jpg, jpeg, png, pdf
    const allowedExtensions = ["jpg", "jpeg", "png", "pdf"];
    if (!allowedExtensions.includes(ext)) {
      throw new Error(`Định dạng file .${ext} không được hỗ trợ. Chỉ cho phép jpg, jpeg, png, pdf.`);
    }

    // Xác định mimeType
    let mimeType = "application/octet-stream";
    if (ext === "jpg" || ext === "jpeg") mimeType = "image/jpeg";
    else if (ext === "png") mimeType = "image/png";
    else if (ext === "pdf") mimeType = "application/pdf";

    // Sinh tên file bằng UUID
    const fileName = `${uuidv4()}.${ext}`;
    
    // Tạo thư mục khách hàng
    const customerDir = await this.createCustomerFolder(customerId);
    const absolutePath = path.join(customerDir, fileName);
    
    // Tính toán relative path để lưu vào DB (ví dụ: uploads/customers/12/uuid.jpg)
    const relativePath = path.join(env.IMAGE_BASE_PATH, customerId.toString(), fileName).replace(/\\/g, "/");

    logger.info(`Lưu file cục bộ vào đường dẫn: ${absolutePath}`);
    
    // Ghi file buffer ra ổ cứng
    await fs.writeFile(absolutePath, fileBuffer);
    
    const size = fileBuffer.length;

    return {
      fileName,
      relativePath,
      absolutePath,
      size,
      mimeType,
    };
  }

  /**
   * Xóa một file ảnh cụ thể theo relativePath
   */
  async deleteImage(relativePath: string): Promise<void> {
    try {
      const absolutePath = path.resolve(process.cwd(), relativePath);
      logger.info(`Xóa file cục bộ: ${absolutePath}`);
      await fs.unlink(absolutePath);
    } catch (error: any) {
      if (error.code !== "ENOENT") {
        logger.error(`Lỗi khi xóa file ${relativePath}:`, error);
        throw error;
      }
      logger.warn(`File không tồn tại để xóa: ${relativePath}`);
    }
  }

  /**
   * Xóa toàn bộ thư mục chứa ảnh của khách hàng khi xóa khách hàng
   */
  async deleteCustomerFolder(customerId: number): Promise<void> {
    const customerDir = path.join(this.baseDir, customerId.toString());
    try {
      logger.info(`Xóa toàn bộ thư mục khách hàng: ${customerDir}`);
      await fs.rm(customerDir, { recursive: true, force: true });
    } catch (error) {
      logger.error(`Lỗi khi xóa thư mục khách hàng ${customerId}:`, error);
      throw error;
    }
  }

  /**
   * Lấy đường dẫn tuyệt đối của file từ relativePath
   */
  getImagePath(relativePath: string): string {
    return path.resolve(process.cwd(), relativePath);
  }

  /**
   * Kiểm tra file có tồn tại hay không
   */
  async exists(relativePath: string): Promise<boolean> {
    try {
      const absolutePath = this.getImagePath(relativePath);
      await fs.access(absolutePath);
      return true;
    } catch {
      return false;
    }
  }
}
