import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "schedule_slots" ADD COLUMN "live" boolean DEFAULT false;
  ALTER TABLE "schedule_overrides" ADD COLUMN "live" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "schedule_slots" DROP COLUMN "live";
  ALTER TABLE "schedule_overrides" DROP COLUMN "live";`)
}
