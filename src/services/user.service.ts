import { UserRepository } from "../repositories/user.repository";
import { logger } from "../utils/logger";

/**
 * User Service — Business Logic Layer.
 * Xử lý logic nghiệp vụ liên quan đến user.
 * Gọi Repository để truy cập dữ liệu.
 */
export class UserService {
  private userRepository: UserRepository;

  constructor() {
    this.userRepository = new UserRepository();
  }

  /**
   * Đăng ký hoặc cập nhật user từ thông tin Telegram.
   */
  async registerUser(data: {
    telegramId: number;
    username?: string;
    firstName?: string;
    lastName?: string;
  }) {
    logger.info(`Registering user: ${data.telegramId} (@${data.username})`);

    const user = await this.userRepository.findOrCreate(data);

    logger.info(`User registered successfully: ${user.id}`);
    return user;
  }

  /**
   * Lấy thông tin user bằng Telegram ID.
   */
  async getUserByTelegramId(telegramId: number) {
    return this.userRepository.findByTelegramId(telegramId);
  }
}
