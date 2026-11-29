ALTER TABLE "room_types" ADD COLUMN "category" text DEFAULT 'Standard & Deluxe' NOT NULL;--> statement-breakpoint
ALTER TABLE "room_types" ADD COLUMN "size_sqm" integer DEFAULT 22 NOT NULL;--> statement-breakpoint
ALTER TABLE "room_types" ADD COLUMN "bed_type" text DEFAULT '1 Queen Bed' NOT NULL;--> statement-breakpoint
ALTER TABLE "room_types" ADD COLUMN "images" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "room_types" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;