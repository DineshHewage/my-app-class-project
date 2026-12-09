/*
  Warnings:

  - The values [DETELE_CUSTOMER] on the enum `Permission` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "Permission_new" AS ENUM ('ALL', 'CREATE_STAFF', 'READ_STAFF', 'UPDATE_STAFF', 'DELETE_STAFF', 'CREATE_CUSTOMER', 'READ_CUSTOMER', 'UPDATE_CUSTOMER', 'DELETE_CUSTOMER', 'CREATE_PRODUCT', 'MANAGE_PRODUCT');
ALTER TABLE "User" ALTER COLUMN "permission" TYPE "Permission_new"[] USING ("permission"::text::"Permission_new"[]);
ALTER TYPE "Permission" RENAME TO "Permission_old";
ALTER TYPE "Permission_new" RENAME TO "Permission";
DROP TYPE "public"."Permission_old";
COMMIT;
