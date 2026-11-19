import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_news_stories_status" AS ENUM('draft', 'ready', 'published');
  CREATE TABLE "news_sections" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"order" numeric DEFAULT 10,
  	"fixed" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "news_feeds" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"url" varchar NOT NULL,
  	"section_id" integer NOT NULL,
  	"enabled" boolean DEFAULT true,
  	"include_categories" varchar,
  	"exclude_categories" varchar,
  	"include_keywords" varchar,
  	"exclude_keywords" varchar,
  	"fallback_image_id" integer,
  	"last_checked_at" timestamp(3) with time zone,
  	"last_success_at" timestamp(3) with time zone,
  	"last_error" varchar,
  	"last_count" numeric,
  	"etag" varchar,
  	"last_modified" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "wire_items" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"feed_id" integer NOT NULL,
  	"section_id" integer NOT NULL,
  	"guid" varchar NOT NULL,
  	"link" varchar NOT NULL,
  	"link_key" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"title_key" varchar,
  	"summary" varchar,
  	"image" varchar,
  	"category" varchar,
  	"published_at" timestamp(3) with time zone NOT NULL,
  	"top_story_until" timestamp(3) with time zone,
  	"featured" boolean DEFAULT false,
  	"hidden" boolean DEFAULT false,
  	"used_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "news_stories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"headline" varchar NOT NULL,
  	"summary" varchar NOT NULL,
  	"image_id" integer,
  	"byline" varchar,
  	"body" jsonb,
  	"status" "enum_news_stories_status" DEFAULT 'draft' NOT NULL,
  	"publish_at" timestamp(3) with time zone,
  	"for_air" boolean DEFAULT false,
  	"top_story_until" timestamp(3) with time zone,
  	"featured" boolean,
  	"based_on_id" integer,
  	"author_id" integer,
  	"slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "news_sections_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "news_feeds_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "wire_items_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "news_stories_id" integer;
  ALTER TABLE "news_feeds" ADD CONSTRAINT "news_feeds_section_id_news_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."news_sections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "news_feeds" ADD CONSTRAINT "news_feeds_fallback_image_id_media_id_fk" FOREIGN KEY ("fallback_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wire_items" ADD CONSTRAINT "wire_items_feed_id_news_feeds_id_fk" FOREIGN KEY ("feed_id") REFERENCES "public"."news_feeds"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wire_items" ADD CONSTRAINT "wire_items_section_id_news_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."news_sections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wire_items" ADD CONSTRAINT "wire_items_used_by_id_news_stories_id_fk" FOREIGN KEY ("used_by_id") REFERENCES "public"."news_stories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "news_stories" ADD CONSTRAINT "news_stories_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "news_stories" ADD CONSTRAINT "news_stories_based_on_id_wire_items_id_fk" FOREIGN KEY ("based_on_id") REFERENCES "public"."wire_items"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "news_stories" ADD CONSTRAINT "news_stories_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "news_sections_slug_idx" ON "news_sections" USING btree ("slug");
  CREATE INDEX "news_sections_updated_at_idx" ON "news_sections" USING btree ("updated_at");
  CREATE INDEX "news_sections_created_at_idx" ON "news_sections" USING btree ("created_at");
  CREATE UNIQUE INDEX "news_feeds_url_idx" ON "news_feeds" USING btree ("url");
  CREATE INDEX "news_feeds_section_idx" ON "news_feeds" USING btree ("section_id");
  CREATE INDEX "news_feeds_fallback_image_idx" ON "news_feeds" USING btree ("fallback_image_id");
  CREATE INDEX "news_feeds_updated_at_idx" ON "news_feeds" USING btree ("updated_at");
  CREATE INDEX "news_feeds_created_at_idx" ON "news_feeds" USING btree ("created_at");
  CREATE INDEX "wire_items_feed_idx" ON "wire_items" USING btree ("feed_id");
  CREATE INDEX "wire_items_section_idx" ON "wire_items" USING btree ("section_id");
  CREATE INDEX "wire_items_guid_idx" ON "wire_items" USING btree ("guid");
  CREATE INDEX "wire_items_link_key_idx" ON "wire_items" USING btree ("link_key");
  CREATE INDEX "wire_items_title_key_idx" ON "wire_items" USING btree ("title_key");
  CREATE INDEX "wire_items_published_at_idx" ON "wire_items" USING btree ("published_at");
  CREATE INDEX "wire_items_hidden_idx" ON "wire_items" USING btree ("hidden");
  CREATE INDEX "wire_items_used_by_idx" ON "wire_items" USING btree ("used_by_id");
  CREATE INDEX "wire_items_updated_at_idx" ON "wire_items" USING btree ("updated_at");
  CREATE INDEX "wire_items_created_at_idx" ON "wire_items" USING btree ("created_at");
  CREATE INDEX "news_stories_image_idx" ON "news_stories" USING btree ("image_id");
  CREATE INDEX "news_stories_status_idx" ON "news_stories" USING btree ("status");
  CREATE INDEX "news_stories_publish_at_idx" ON "news_stories" USING btree ("publish_at");
  CREATE INDEX "news_stories_based_on_idx" ON "news_stories" USING btree ("based_on_id");
  CREATE INDEX "news_stories_author_idx" ON "news_stories" USING btree ("author_id");
  CREATE UNIQUE INDEX "news_stories_slug_idx" ON "news_stories" USING btree ("slug");
  CREATE INDEX "news_stories_updated_at_idx" ON "news_stories" USING btree ("updated_at");
  CREATE INDEX "news_stories_created_at_idx" ON "news_stories" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_news_sections_fk" FOREIGN KEY ("news_sections_id") REFERENCES "public"."news_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_news_feeds_fk" FOREIGN KEY ("news_feeds_id") REFERENCES "public"."news_feeds"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_wire_items_fk" FOREIGN KEY ("wire_items_id") REFERENCES "public"."wire_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_news_stories_fk" FOREIGN KEY ("news_stories_id") REFERENCES "public"."news_stories"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_news_sections_id_idx" ON "payload_locked_documents_rels" USING btree ("news_sections_id");
  CREATE INDEX "payload_locked_documents_rels_news_feeds_id_idx" ON "payload_locked_documents_rels" USING btree ("news_feeds_id");
  CREATE INDEX "payload_locked_documents_rels_wire_items_id_idx" ON "payload_locked_documents_rels" USING btree ("wire_items_id");
  CREATE INDEX "payload_locked_documents_rels_news_stories_id_idx" ON "payload_locked_documents_rels" USING btree ("news_stories_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "news_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "news_feeds" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "wire_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "news_stories" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "news_sections" CASCADE;
  DROP TABLE "news_feeds" CASCADE;
  DROP TABLE "wire_items" CASCADE;
  DROP TABLE "news_stories" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_news_sections_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_news_feeds_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_wire_items_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_news_stories_fk";
  
  DROP INDEX "payload_locked_documents_rels_news_sections_id_idx";
  DROP INDEX "payload_locked_documents_rels_news_feeds_id_idx";
  DROP INDEX "payload_locked_documents_rels_wire_items_id_idx";
  DROP INDEX "payload_locked_documents_rels_news_stories_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "news_sections_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "news_feeds_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "wire_items_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "news_stories_id";
  DROP TYPE "public"."enum_news_stories_status";`)
}
