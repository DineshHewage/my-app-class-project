/*
  Warnings:

  - You are about to drop the column `url` on the `Media` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[index]` on the table `Media` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `storageService` to the `Media` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "StorageService" AS ENUM ('SUPERBASE', 'AWS_S3');

-- AlterTable
ALTER TABLE "Media" DROP COLUMN "url",
ADD COLUMN     "index" SERIAL NOT NULL,
ADD COLUMN     "storageService" "StorageService" NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Media_index_key" ON "Media"("index");
