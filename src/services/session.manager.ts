import { logger } from "../utils/logger";

export interface CustomerSession {
  chatId: number;
  telegramUserId: number;
  customerId: number;
  customerName: string | null;
  cccd: string | null;
  createdAt: Date;
  expiredAt: Date;
}

export class SessionManager {
  private static instance: SessionManager;
  private sessions: Map<string, CustomerSession> = new Map();
  private readonly TTL_MS = 5 * 60 * 1000; // 5 phút

  private constructor() {
    // Tự động dọn dẹp các session hết hạn định kỳ mỗi phút
    setInterval(() => this.cleanupExpiredSessions(), 60 * 1000);
  }

  public static getInstance(): SessionManager {
    if (!SessionManager.instance) {
      SessionManager.instance = new SessionManager();
    }
    return SessionManager.instance;
  }

  private getSessionKey(chatId: number, telegramUserId: number): string {
    return `${chatId}:${telegramUserId}`;
  }

  /**
   * Tạo session mới hoặc ghi đè session hiện có
   */
  public createSession(
    chatId: number,
    telegramUserId: number,
    customerId: number,
    customerName: string | null,
    cccd: string | null
  ): CustomerSession {
    const key = this.getSessionKey(chatId, telegramUserId);
    const now = new Date();
    const expiredAt = new Date(now.getTime() + this.TTL_MS);

    const session: CustomerSession = {
      chatId,
      telegramUserId,
      customerId,
      customerName,
      cccd,
      createdAt: now,
      expiredAt,
    };

    this.sessions.set(key, session);
    logger.info(
      `[Session Created] Key: ${key}, Customer ID: ${customerId}, Name: "${customerName || "N/A"}", Expired at: ${expiredAt.toLocaleTimeString()}`
    );
    return session;
  }

  /**
   * Lấy session hợp lệ
   */
  public getSession(chatId: number, telegramUserId: number): CustomerSession | null {
    const key = this.getSessionKey(chatId, telegramUserId);
    const session = this.sessions.get(key);

    if (!session) {
      return null;
    }

    const now = new Date();
    if (now > session.expiredAt) {
      logger.info(`[Session Expired] Key: ${key}, Customer ID: ${session.customerId}`);
      this.sessions.delete(key);
      return null;
    }

    return session;
  }

  /**
   * Gia hạn session thêm 5 phút
   */
  public refreshSession(chatId: number, telegramUserId: number): boolean {
    const key = this.getSessionKey(chatId, telegramUserId);
    const session = this.sessions.get(key);

    if (!session) {
      return false;
    }

    const now = new Date();
    if (now > session.expiredAt) {
      this.sessions.delete(key);
      return false;
    }

    session.expiredAt = new Date(now.getTime() + this.TTL_MS);
    logger.info(`[Session Updated] Key: ${key}, New expired at: ${session.expiredAt.toLocaleTimeString()}`);
    return true;
  }

  /**
   * Xóa session
   */
  public deleteSession(chatId: number, telegramUserId: number): void {
    const key = this.getSessionKey(chatId, telegramUserId);
    if (this.sessions.has(key)) {
      logger.info(`[Session Deleted] Key: ${key}`);
      this.sessions.delete(key);
    }
  }

  /**
   * Dọn dẹp tất cả các session đã hết hạn khỏi memory
   */
  private cleanupExpiredSessions(): void {
    const now = new Date();
    let count = 0;
    for (const [key, session] of this.sessions.entries()) {
      if (now > session.expiredAt) {
        this.sessions.delete(key);
        count++;
      }
    }
    if (count > 0) {
      logger.info(`[Session Cleanup] Removed ${count} expired sessions from memory.`);
    }
  }
}
