import dotenv from "dotenv";

dotenv.config();

export const env = {
  // Telegram
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || "",

  // Database
  DATABASE_URL: process.env.DATABASE_URL || "",

  // App
  NODE_ENV: process.env.NODE_ENV || "development",
  LOG_LEVEL: process.env.LOG_LEVEL || "info",

  // Local Storage
  UPLOAD_DIR: process.env.UPLOAD_DIR || "uploads",
  IMAGE_BASE_PATH: process.env.IMAGE_BASE_PATH || "uploads/customers",

  // Security whitelist
  ADMIN_WHITELIST: (process.env.ADMIN_WHITELIST || "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => id !== ""),
} as const;

/**
 * Validate tất cả biến môi trường bắt buộc.
 * Gọi khi khởi động app để fail-fast nếu thiếu config.
 */
export function validateEnv(): void {
  const required: (keyof typeof env)[] = [
    "TELEGRAM_BOT_TOKEN",
    "DATABASE_URL",
    "UPLOAD_DIR",
    "IMAGE_BASE_PATH",
  ];

  const missing = required.filter((key) => !env[key]);

  if (missing.length > 0) {
    throw new Error(
      `❌ Missing required environment variables:\n${missing.map((k) => `  - ${k}`).join("\n")}`
    );
  }
}
