import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_schedule_overrides_airs" AS ENUM('program', 'ewtn');
  ALTER TABLE "schedule_overrides" ALTER COLUMN "title" DROP NOT NULL;
  ALTER TABLE "schedule_overrides" ADD COLUMN "airs" "enum_schedule_overrides_airs" DEFAULT 'program' NOT NULL;
  ALTER TABLE "schedule_overrides" ADD COLUMN "end_date" timestamp(3) with time zone;
  CREATE INDEX "schedule_overrides_end_date_idx" ON "schedule_overrides" USING btree ("end_date");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "schedule_overrides_end_date_idx";
  ALTER TABLE "schedule_overrides" ALTER COLUMN "title" SET NOT NULL;
  ALTER TABLE "schedule_overrides" DROP COLUMN "airs";
  ALTER TABLE "schedule_overrides" DROP COLUMN "end_date";
  DROP TYPE "public"."enum_schedule_overrides_airs";`)
}
