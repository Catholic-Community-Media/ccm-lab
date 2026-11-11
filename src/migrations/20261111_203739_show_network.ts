import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_shows_network" AS ENUM('ewtn', 'ave-maria', 'other');
  ALTER TABLE "shows" ADD COLUMN "network" "enum_shows_network" DEFAULT 'ewtn';
  ALTER TABLE "shows" ADD COLUMN "network_name" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shows" DROP COLUMN "network";
  ALTER TABLE "shows" DROP COLUMN "network_name";
  DROP TYPE "public"."enum_shows_network";`)
}
