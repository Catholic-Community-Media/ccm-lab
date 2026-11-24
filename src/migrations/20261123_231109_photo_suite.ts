import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_photo_graphics_tags_color" AS ENUM('red', 'navy', 'gold', 'blue');
  CREATE TYPE "public"."enum_photo_graphics_logo" AS ENUM('mark', 'horizontal');
  CREATE TABLE "photo_graphics_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL,
  	"color" "enum_photo_graphics_tags_color" DEFAULT 'red' NOT NULL
  );
  
  CREATE TABLE "photo_graphics_credits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "photo_graphics" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"logo" "enum_photo_graphics_logo" DEFAULT 'mark',
  	"fallback_photo_id" integer,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "news_stories" ADD COLUMN "photo_shapes" jsonb;
  ALTER TABLE "photo_graphics_tags" ADD CONSTRAINT "photo_graphics_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."photo_graphics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "photo_graphics_credits" ADD CONSTRAINT "photo_graphics_credits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."photo_graphics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "photo_graphics" ADD CONSTRAINT "photo_graphics_fallback_photo_id_media_id_fk" FOREIGN KEY ("fallback_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "photo_graphics_tags_order_idx" ON "photo_graphics_tags" USING btree ("_order");
  CREATE INDEX "photo_graphics_tags_parent_id_idx" ON "photo_graphics_tags" USING btree ("_parent_id");
  CREATE INDEX "photo_graphics_credits_order_idx" ON "photo_graphics_credits" USING btree ("_order");
  CREATE INDEX "photo_graphics_credits_parent_id_idx" ON "photo_graphics_credits" USING btree ("_parent_id");
  CREATE INDEX "photo_graphics_fallback_photo_idx" ON "photo_graphics" USING btree ("fallback_photo_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "photo_graphics_tags" CASCADE;
  DROP TABLE "photo_graphics_credits" CASCADE;
  DROP TABLE "photo_graphics" CASCADE;
  ALTER TABLE "news_stories" DROP COLUMN "photo_shapes";
  DROP TYPE "public"."enum_photo_graphics_tags_color";
  DROP TYPE "public"."enum_photo_graphics_logo";`)
}
