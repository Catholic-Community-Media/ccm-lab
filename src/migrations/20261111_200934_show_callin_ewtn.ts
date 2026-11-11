import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shows" ADD COLUMN "call_in" varchar;
  ALTER TABLE "shows" ADD COLUMN "ewtn_slug" varchar;
  ALTER TABLE "shows" ADD COLUMN "ewtn_recent" jsonb;
  ALTER TABLE "shows" ADD COLUMN "ewtn_fetched_at" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shows" DROP COLUMN "call_in";
  ALTER TABLE "shows" DROP COLUMN "ewtn_slug";
  ALTER TABLE "shows" DROP COLUMN "ewtn_recent";
  ALTER TABLE "shows" DROP COLUMN "ewtn_fetched_at";`)
}
