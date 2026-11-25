import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_announcement_icon" AS ENUM('none', 'info', 'alert', 'calendar', 'clock', 'radio', 'watch', 'mic', 'heart', 'church', 'weather', 'megaphone', 'bell', 'phone', 'celebrate');
  CREATE TYPE "public"."enum_announcement_tone" AS ENUM('info', 'urgent');
  CREATE TABLE "announcement" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"enabled" boolean DEFAULT false,
  	"text" jsonb,
  	"icon" "enum_announcement_icon" DEFAULT 'none' NOT NULL,
  	"tone" "enum_announcement_tone" DEFAULT 'info' NOT NULL,
  	"starts_at" timestamp(3) with time zone,
  	"ends_at" timestamp(3) with time zone,
  	"hide_during_pledge" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "announcement" CASCADE;
  DROP TYPE "public"."enum_announcement_icon";
  DROP TYPE "public"."enum_announcement_tone";`)
}
