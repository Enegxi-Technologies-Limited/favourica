ALTER TYPE "public"."payment_type" ADD VALUE 'full' BEFORE 'balance';--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "pay_in_full" boolean DEFAULT false NOT NULL;