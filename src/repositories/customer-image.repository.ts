import { prisma } from "../database/prisma";
import { logger } from "../utils/logger";

export interface CreateCustomerImageInput {
  customerId: number;
  fileName: string;
  filePath: string;
  mimeType: string;
  fileSize: number;
}

export class CustomerImageRepository {
  /**
   * Lưu thông tin ảnh mới của Customer vào database
   */
  async create(data: CreateCustomerImageInput) {
    logger.info(`Saving image metadata to DB for customerId: ${data.customerId}`);
    return prisma.customerImage.create({
      data: {
        customerId: data.customerId,
        fileName: data.fileName,
        filePath: data.filePath,
        mimeType: data.mimeType,
        fileSize: data.fileSize,
      },
    });
  }

  /**
   * Lấy danh sách ảnh của một Customer
   */
  async findByCustomerId(customerId: number) {
    return prisma.customerImage.findMany({
      where: { customerId },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Xóa thông tin ảnh theo ID
   */
  async deleteById(id: number) {
    logger.info(`Deleting image metadata from DB for ID: ${id}`);
    return prisma.customerImage.delete({
      where: { id },
    });
  }
}
