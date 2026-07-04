import TelegramBot from "node-telegram-bot-api";
import { logger } from "../utils/logger";

/**
 * Phân loại message type từ Telegram Message object.
 */
export function getMessageType(msg: TelegramBot.Message): string {
  if (msg.text) return "text";
  if (msg.photo) return "photo";
  if (msg.video) return "video";
  if (msg.document) return "document";
  if (msg.audio) return "audio";
  if (msg.voice) return "voice";
  if (msg.video_note) return "video_note";
  if (msg.sticker) return "sticker";
  if (msg.animation) return "animation";
  if (msg.contact) return "contact";
  if (msg.location) return "location";
  if (msg.poll) return "poll";
  if (msg.dice) return "dice";
  if (msg.new_chat_members) return "new_chat_members";
  if (msg.left_chat_member) return "left_chat_member";
  if (msg.new_chat_title) return "new_chat_title";
  if (msg.new_chat_photo) return "new_chat_photo";
  if (msg.pinned_message) return "pinned_message";
  if (msg.game) return "game";
  if (msg.venue) return "venue";
  if (msg.invoice) return "invoice";
  if (msg.successful_payment) return "successful_payment";
  return "unknown";
}

/**
 * Trích xuất nội dung chính của message để log.
 */
export function extractMessageContent(msg: TelegramBot.Message): string {
  const parts: string[] = [];

  // Text content
  if (msg.text) {
    parts.push(`Text: "${msg.text}"`);
  }

  // Photo — lấy ảnh có resolution cao nhất (phần tử cuối mảng)
  if (msg.photo && msg.photo.length > 0) {
    const bestPhoto = msg.photo[msg.photo.length - 1];
    parts.push(`Photo: file_id=${bestPhoto.file_id}, ${bestPhoto.width}x${bestPhoto.height}`);
  }

  // Caption (đi kèm photo, video, document, animation, audio, voice)
  if (msg.caption) {
    parts.push(`Caption: "${msg.caption}"`);
  }

  // Video
  if (msg.video) {
    parts.push(`Video: file_id=${msg.video.file_id}, ${msg.video.duration}s`);
  }

  // Document
  if (msg.document) {
    parts.push(`Document: ${msg.document.file_name || "unknown"}, file_id=${msg.document.file_id}`);
  }

  // Audio
  if (msg.audio) {
    parts.push(`Audio: ${msg.audio.title || "untitled"}, ${msg.audio.duration}s`);
  }

  // Voice
  if (msg.voice) {
    parts.push(`Voice: ${msg.voice.duration}s, file_id=${msg.voice.file_id}`);
  }

  // Video note (circle video)
  if (msg.video_note) {
    parts.push(`VideoNote: ${msg.video_note.duration}s, file_id=${msg.video_note.file_id}`);
  }

  // Sticker
  if (msg.sticker) {
    parts.push(`Sticker: ${msg.sticker.emoji || ""} set=${msg.sticker.set_name || "none"}`);
  }

  // Animation (GIF)
  if (msg.animation) {
    parts.push(`Animation: file_id=${msg.animation.file_id}`);
  }

  // Contact
  if (msg.contact) {
    parts.push(`Contact: ${msg.contact.first_name} ${msg.contact.phone_number}`);
  }

  // Location
  if (msg.location) {
    parts.push(`Location: lat=${msg.location.latitude}, lng=${msg.location.longitude}`);
  }

  // Poll
  if (msg.poll) {
    parts.push(`Poll: "${msg.poll.question}"`);
  }

  // Dice
  if (msg.dice) {
    parts.push(`Dice: ${msg.dice.emoji} value=${msg.dice.value}`);
  }

  // New chat members
  if (msg.new_chat_members) {
    const names = msg.new_chat_members.map((m) => `@${m.username || m.first_name}`).join(", ");
    parts.push(`NewMembers: ${names}`);
  }

  // Left chat member
  if (msg.left_chat_member) {
    parts.push(`LeftMember: @${msg.left_chat_member.username || msg.left_chat_member.first_name}`);
  }

  // Pinned message
  if (msg.pinned_message) {
    parts.push(`PinnedMessage: msg_id=${msg.pinned_message.message_id}`);
  }

  // Forward info
  if (msg.forward_from) {
    parts.push(`ForwardedFrom: @${msg.forward_from.username || msg.forward_from.first_name}`);
  }
  if (msg.forward_from_chat) {
    parts.push(`ForwardedFromChat: ${msg.forward_from_chat.title || msg.forward_from_chat.id}`);
  }

  // Reply info
  if (msg.reply_to_message) {
    parts.push(`ReplyTo: msg_id=${msg.reply_to_message.message_id}`);
  }

  return parts.join(" | ") || "Empty message";
}

/**
 * Format thông tin sender.
 */
export function formatSender(msg: TelegramBot.Message): string {
  const user = msg.from;
  if (!user) return "Unknown";

  const parts: string[] = [];
  if (user.first_name) parts.push(user.first_name);
  if (user.last_name) parts.push(user.last_name);
  if (user.username) parts.push(`(@${user.username})`);
  parts.push(`[id:${user.id}]`);

  return parts.join(" ");
}

/**
 * Format thông tin chat (group/private).
 */
export function formatChat(msg: TelegramBot.Message): string {
  const chat = msg.chat;
  const parts: string[] = [`type=${chat.type}`];

  if (chat.title) parts.push(`"${chat.title}"`);
  if (chat.type === "private") {
    parts.push(`@${(chat as any).username || chat.first_name || "unknown"}`);
  }
  parts.push(`[id:${chat.id}]`);

  return parts.join(" ");
}

/**
 * Log đầy đủ thông tin message ra console.
 */
export function logMessage(msg: TelegramBot.Message): void {
  const type = getMessageType(msg);
  const sender = formatSender(msg);
  const chat = formatChat(msg);
  const content = extractMessageContent(msg);
  const date = new Date(msg.date * 1000).toISOString();

  logger.info(
    `📨 [MSG #${msg.message_id}] ${date}\n` +
    `   Chat: ${chat}\n` +
    `   From: ${sender}\n` +
    `   Type: ${type}\n` +
    `   Content: ${content}`
  );
}
