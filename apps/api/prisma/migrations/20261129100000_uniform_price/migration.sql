-- AlterTable
ALTER TABLE "Booking" DROP COLUMN "expenseMode",
DROP COLUMN "extrasCents",
DROP COLUMN "hostModifierPct",
DROP COLUMN "tourCents";

-- AlterTable
ALTER TABLE "HostProfile" DROP COLUMN "expenseMode",
DROP COLUMN "extrasPerPersonCents",
DROP COLUMN "priceModifierPct";

-- DropEnum
DROP TYPE "ExpenseMode";

