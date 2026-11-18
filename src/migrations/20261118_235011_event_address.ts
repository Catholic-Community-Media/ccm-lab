import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_menu" ALTER COLUMN "tree" SET DEFAULT '{"columns":[],"quickLinks":[],"footer":[],"give":{"main":null,"cards":[]}}'::jsonb;
  ALTER TABLE "events" ADD COLUMN "address" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_menu" ALTER COLUMN "tree" SET DEFAULT '{"columns":[],"quickLinks":[],"footer":[]}'::jsonb;
  ALTER TABLE "events" DROP COLUMN "address";`)
}
