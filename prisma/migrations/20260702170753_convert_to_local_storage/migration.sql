/*
  Warnings:

  - You are about to drop the column `image_path` on the `customer_images` table. All the data in the column will be lost.
  - You are about to drop the column `telegram_file_id` on the `customer_images` table. All the data in the column will be lost.
  - Added the required column `file_name` to the `customer_images` table without a default value. This is not possible if the table is not empty.
  - Added the required column `file_path` to the `customer_images` table without a default value. This is not possible if the table is not empty.
  - Added the required column `file_size` to the `customer_images` table without a default value. This is not possible if the table is not empty.
  - Added the required column `mime_type` to the `customer_images` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `customer_images` DROP COLUMN `image_path`,
    DROP COLUMN `telegram_file_id`,
    ADD COLUMN `file_name` VARCHAR(255) NOT NULL,
    ADD COLUMN `file_path` TEXT NOT NULL,
    ADD COLUMN `file_size` INTEGER NOT NULL,
    ADD COLUMN `mime_type` VARCHAR(100) NOT NULL;
