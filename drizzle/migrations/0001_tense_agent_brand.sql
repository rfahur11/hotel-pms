CREATE TYPE "public"."theme_preset" AS ENUM('classic-stone', 'tropical-resort', 'urban-boutique');--> statement-breakpoint
CREATE TABLE "hotel_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"hotel_name" text NOT NULL,
	"tagline" text NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"logo_url" text,
	"hero_image_url" text,
	"theme_preset" "theme_preset" DEFAULT 'classic-stone' NOT NULL,
	"accent_color" text DEFAULT '#1c1917' NOT NULL,
	"arrival_cutoff_hour" integer DEFAULT 18 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
