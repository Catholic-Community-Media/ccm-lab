import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_news_stories_type" AS ENUM('news', 'reflection');
  ALTER TABLE "news_stories" ALTER COLUMN "headline" DROP NOT NULL;
  ALTER TABLE "news_stories" ALTER COLUMN "summary" DROP NOT NULL;
  ALTER TABLE "news_stories" ADD COLUMN "type" "enum_news_stories_type" DEFAULT 'news' NOT NULL;
  ALTER TABLE "news_stories" ADD COLUMN "reflection_date" timestamp(3) with time zone;
  ALTER TABLE "news_stories" ADD COLUMN "citation" varchar;
  CREATE INDEX "news_stories_reflection_date_idx" ON "news_stories" USING btree ("reflection_date");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "news_stories_reflection_date_idx";
  ALTER TABLE "news_stories" ALTER COLUMN "headline" SET NOT NULL;
  ALTER TABLE "news_stories" ALTER COLUMN "summary" SET NOT NULL;
  ALTER TABLE "news_stories" DROP COLUMN "type";
  ALTER TABLE "news_stories" DROP COLUMN "reflection_date";
  ALTER TABLE "news_stories" DROP COLUMN "citation";
  DROP TYPE "public"."enum_news_stories_type";`)
}
