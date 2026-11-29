-- CreateEnum
CREATE TYPE "ApplicationStatus" AS ENUM ('PENDING', 'APPROVED', 'DECLINED', 'WITHDRAWN');

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "city" TEXT,
ADD COLUMN     "hostGender" "Gender",
ADD COLUMN     "language" TEXT,
ADD COLUMN     "wishes" TEXT,
ALTER COLUMN "hostId" DROP NOT NULL;

-- Existing bookings were all made with one host: their city is the host's.
UPDATE "Booking" AS b SET "city" = hp."city" FROM "HostProfile" AS hp WHERE hp."userId" = b."hostId";

-- CreateTable
CREATE TABLE "Application" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "hostId" TEXT NOT NULL,
    "message" TEXT,
    "status" "ApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Application_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Application_hostId_status_idx" ON "Application"("hostId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Application_bookingId_hostId_key" ON "Application"("bookingId", "hostId");

-- CreateIndex
CREATE INDEX "Booking_status_city_idx" ON "Booking"("status", "city");

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
