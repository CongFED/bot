import { prisma } from "../database/prisma";
import { logger } from "../utils/logger";

/**
 * User Repository — Data Access Layer.
 * Chịu trách nhiệm tương tác trực tiếp với database thông qua Prisma.
 */
export class UserRepository {
  /**
   * Tìm user bằng Telegram ID.
   */
  async findByTelegramId(telegramId: number) {
    return prisma.user.findUnique({
      where: { telegramId },
    });
  }

  /**
   * Tạo user mới.
   */
  async create(data: {
    telegramId: number;
    username?: string;
    firstName?: string;
    lastName?: string;
  }) {
    logger.info(`Creating user with telegramId: ${data.telegramId}`);
    return prisma.user.create({ data });
  }

  /**
   * Tìm hoặc tạo user (upsert).
   */
  async findOrCreate(data: {
    telegramId: number;
    username?: string;
    firstName?: string;
    lastName?: string;
  }) {
    return prisma.user.upsert({
      where: { telegramId: data.telegramId },
      update: {
        username: data.username,
        firstName: data.firstName,
        lastName: data.lastName,
      },
      create: data,
    });
  }
}
