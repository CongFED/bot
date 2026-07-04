# 🤖 Telegram Bot — NodeJS + TypeScript

Telegram Bot được xây dựng với **Clean Architecture**, sử dụng NodeJS, TypeScript, Prisma ORM và MySQL.

## 📁 Cấu trúc Project

```
src/
├── bot/                  # Khởi tạo & cấu hình Telegram Bot
│   └── index.ts
├── config/               # Cấu hình environment variables
│   └── env.ts
├── database/             # Prisma client singleton & kết nối DB
│   └── prisma.ts
├── handlers/             # Xử lý các lệnh / sự kiện từ Telegram
│   ├── index.ts          # Đăng ký tất cả handlers
│   └── start.handler.ts  # Handler cho lệnh /start
├── repositories/         # Data Access Layer — tương tác với database
│   ├── index.ts
│   └── user.repository.ts
├── services/             # Business Logic Layer — xử lý nghiệp vụ
│   ├── index.ts
│   └── user.service.ts
├── utils/                # Tiện ích (logger, helpers, ...)
│   └── logger.ts
└── index.ts              # Entry point — khởi động app
```

## 🏗️ Kiến trúc (Clean Architecture)

```
Handler → Service → Repository → Database (Prisma)
```

| Layer          | Trách nhiệm                                  |
|----------------|-----------------------------------------------|
| **Handlers**   | Nhận & phản hồi message/command từ Telegram   |
| **Services**   | Xử lý logic nghiệp vụ                        |
| **Repositories** | Truy vấn database thông qua Prisma          |
| **Database**   | Prisma Client singleton, quản lý kết nối      |

## ⚙️ Cài đặt

### 1. Clone & cài dependencies

```bash
npm install
```

### 2. Cấu hình biến môi trường

Copy `.env.example` thành `.env` và điền thông tin:

```bash
cp .env.example .env
```

```env
TELEGRAM_BOT_TOKEN=your_bot_token_here
DATABASE_URL="mysql://root:password@localhost:3306/telegram_bot"
NODE_ENV=development
LOG_LEVEL=info

# Cloudinary
CLOUDINARY_CLOUD_NAME=dn8ovj988
CLOUDINARY_API_KEY=395488636114573
CLOUDINARY_API_SECRET=95JtFRhXmMe3fKW-CO82GKY8px0
CLOUDINARY_FOLDER=wedding-online
```

> 💡 Lấy Bot Token từ [@BotFather](https://t.me/BotFather) trên Telegram.

### 3. Khởi tạo Database

```bash
# Tạo database MySQL trước (nếu chưa có)
# mysql -u root -p -e "CREATE DATABASE telegram_bot;"

# Generate Prisma Client
npm run prisma:generate

# Chạy migration
npm run prisma:migrate
```

## 🚀 Scripts

| Script                   | Mô tả                               |
|--------------------------|--------------------------------------|
| `npm run dev`            | Chạy dev server (hot-reload với tsx) |
| `npm run build`          | Build TypeScript → JavaScript        |
| `npm start`              | Chạy production (từ `dist/`)         |
| `npm run prisma:generate`| Generate Prisma Client               |
| `npm run prisma:migrate` | Chạy database migration              |
| `npm run prisma:studio`  | Mở Prisma Studio (GUI quản lý DB)   |

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Language**: TypeScript
- **Telegram API**: node-telegram-bot-api
- **ORM**: Prisma
- **Database**: MySQL
- **Logging**: Winston
- **Config**: dotenv

## 📝 Thêm chức năng mới

### Thêm một command handler mới

1. Tạo file `src/handlers/help.handler.ts`:

```typescript
import TelegramBot from "node-telegram-bot-api";
import { logger } from "../utils/logger";

export function registerHelpHandler(bot: TelegramBot): void {
  bot.onText(/\/help/, async (msg) => {
    const chatId = msg.chat.id;
    await bot.sendMessage(chatId, "📖 Danh sách lệnh:\n/start - Bắt đầu\n/help - Trợ giúp");
  });
  logger.info("✅ Registered: /help handler");
}
```

2. Đăng ký trong `src/handlers/index.ts`:

```typescript
import { registerHelpHandler } from "./help.handler";

export function registerAllHandlers(bot: TelegramBot): void {
  registerStartHandler(bot);
  registerHelpHandler(bot); // ← Thêm dòng này
}
```

### Thêm một model mới

1. Thêm model vào `prisma/schema.prisma`.
2. Chạy `npm run prisma:migrate`.
3. Tạo repository trong `src/repositories/`.
4. Tạo service trong `src/services/`.

## 📄 License

MIT
