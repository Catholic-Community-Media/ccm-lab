import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_announcement_tone" ADD VALUE 'gold';
  ALTER TYPE "public"."enum_announcement_tone" ADD VALUE 'violet';
  ALTER TYPE "public"."enum_announcement_tone" ADD VALUE 'rose';
  ALTER TYPE "public"."enum_announcement_tone" ADD VALUE 'green';
  ALTER TYPE "public"."enum_announcement_tone" ADD VALUE 'liturgical';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "announcement" ALTER COLUMN "tone" SET DATA TYPE text;
  ALTER TABLE "announcement" ALTER COLUMN "tone" SET DEFAULT 'info'::text;
  DROP TYPE "public"."enum_announcement_tone";
  CREATE TYPE "public"."enum_announcement_tone" AS ENUM('info', 'urgent');
  ALTER TABLE "announcement" ALTER COLUMN "tone" SET DEFAULT 'info'::"public"."enum_announcement_tone";
  ALTER TABLE "announcement" ALTER COLUMN "tone" SET DATA TYPE "public"."enum_announcement_tone" USING "tone"::"public"."enum_announcement_tone";`)
}
