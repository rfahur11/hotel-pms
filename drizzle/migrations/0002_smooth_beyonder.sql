CREATE TYPE "public"."social_platform" AS ENUM('INSTAGRAM', 'TIKTOK', 'YOUTUBE');--> statement-breakpoint
CREATE TABLE "social_highlights" (
	"id" serial PRIMARY KEY NOT NULL,
	"platform" "social_platform" NOT NULL,
	"title" text NOT NULL,
	"post_url" text NOT NULL,
	"embed_url" text NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
