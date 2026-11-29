-- AlterTable
ALTER TABLE `matches` ADD COLUMN `previousLocationCourt` VARCHAR(100) NULL,
    ADD COLUMN `previousScheduledAt` DATETIME(3) NULL,
    ADD COLUMN `scheduleChangedAt` DATETIME(3) NULL;
