/*
  Warnings:

  - Added the required column `user_id` to the `nutrition_plans` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."nutrition_plans" ADD COLUMN     "user_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "public"."workout_plans" ADD COLUMN     "client_id" TEXT,
ALTER COLUMN "subscription_id" DROP NOT NULL,
ALTER COLUMN "coach_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "workout_plans_client_id_idx" ON "public"."workout_plans"("client_id");

-- AddForeignKey
ALTER TABLE "public"."workout_plans" ADD CONSTRAINT "workout_plans_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."nutrition_plans" ADD CONSTRAINT "nutrition_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
