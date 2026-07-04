import { PrismaClient } from "@prisma/client";
import { logger } from "../utils/logger";

/**
 * Prisma Client Singleton.
 * Đảm bảo chỉ có 1 instance PrismaClient trong toàn bộ app.
 */
const prisma = new PrismaClient({
  log: [
    { level: "query", emit: "event" },
    { level: "error", emit: "event" },
    { level: "warn", emit: "event" },
  ],
});

// Log Prisma queries trong development
prisma.$on("query", (e) => {
  logger.debug(`Prisma Query: ${e.query} — Duration: ${e.duration}ms`);
});

prisma.$on("error", (e) => {
  logger.error(`Prisma Error: ${e.message}`);
});

prisma.$on("warn", (e) => {
  logger.warn(`Prisma Warning: ${e.message}`);
});

/**
 * Kết nối database và verify connection.
 */
export async function connectDatabase(): Promise<void> {
  try {
    await prisma.$connect();
    logger.info("✅ Database connected successfully");
  } catch (error) {
    logger.error("❌ Database connection failed:", error);
    process.exit(1);
  }
}

/**
 * Ngắt kết nối database (graceful shutdown).
 */
export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
  logger.info("🔌 Database disconnected");
}

export { prisma };
