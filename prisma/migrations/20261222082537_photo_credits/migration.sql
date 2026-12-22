-- AlterTable
ALTER TABLE "destination_images" ADD COLUMN     "credit" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "license" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "source_url" TEXT;

-- AlterTable
ALTER TABLE "packages" ADD COLUMN     "image_credit" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "image_license" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "image_source_url" TEXT;
