import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shows" ADD COLUMN "keep_when_off_air" boolean DEFAULT false;
  ALTER TABLE "shows" ADD COLUMN "last_on_ewtn_at" timestamp(3) with time zone;
  ALTER TABLE "shows" ADD COLUMN "off_air_since" timestamp(3) with time zone;
  ALTER TABLE "shows" ADD COLUMN "back_on_air_at" timestamp(3) with time zone;
  ALTER TABLE "ewtn_schedule" ADD COLUMN "off_air_held_back" numeric;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shows" DROP COLUMN "keep_when_off_air";
  ALTER TABLE "shows" DROP COLUMN "last_on_ewtn_at";
  ALTER TABLE "shows" DROP COLUMN "off_air_since";
  ALTER TABLE "shows" DROP COLUMN "back_on_air_at";
  ALTER TABLE "ewtn_schedule" DROP COLUMN "off_air_held_back";`)
}
