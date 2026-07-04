import winston from "winston";
import { env } from "../config/env";

const { combine, timestamp, printf, colorize, errors } = winston.format;

/**
 * Custom log format cho console output.
 */
const logFormat = printf(({ level, message, timestamp, stack }) => {
  const log = `${timestamp} [${level}]: ${stack || message}`;
  return log;
});

/**
 * Winston Logger instance.
 * - Console: colorized output cho development.
 * - File: ghi log error ra file `logs/error.log`.
 * - File: ghi tất cả log ra `logs/combined.log`.
 */
export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  format: combine(
    timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    errors({ stack: true })
  ),
  defaultMeta: { service: "telegram-bot" },
  transports: [
    // Console transport
    new winston.transports.Console({
      format: combine(colorize(), logFormat),
    }),

    // Error log file
    new winston.transports.File({
      filename: "logs/error.log",
      level: "error",
      format: combine(logFormat),
    }),

    // Combined log file
    new winston.transports.File({
      filename: "logs/combined.log",
      format: combine(logFormat),
    }),
  ],
});
