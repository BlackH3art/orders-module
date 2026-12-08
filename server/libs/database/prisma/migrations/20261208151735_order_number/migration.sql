-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "number" SERIAL NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "orders_number_key" ON "orders"("number");


-- Start order numbers at 1001 so they look like real order references (ORD-1001).
ALTER SEQUENCE "orders_number_seq" RESTART WITH 1001;
