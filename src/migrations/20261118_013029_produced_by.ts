import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_shows_produced_by" AS ENUM('ccm', 'ewtn', 'other');
  ALTER TABLE "shows" ADD COLUMN "produced_by" "enum_shows_produced_by";
  UPDATE "shows" SET "produced_by" = CASE
    WHEN "kind" = 'local' THEN 'ccm'::"enum_shows_produced_by"
    WHEN "network_id" IS NULL OR "network_id" IN (SELECT "id" FROM "networks" WHERE "slug" = 'ewtn') THEN 'ewtn'::"enum_shows_produced_by"
    ELSE 'other'::"enum_shows_produced_by" END;
  ALTER TABLE "shows" ALTER COLUMN "produced_by" SET NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shows" DROP COLUMN "produced_by";
  DROP TYPE "public"."enum_shows_produced_by";`)
}
