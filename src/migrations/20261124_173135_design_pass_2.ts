import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { textToLexical } from '../lib/richText/textToLexical'

const NONPROFIT = 'Catholic Community Radio is a 501(c)(3) nonprofit organization. Gifts are tax-deductible to the extent allowed by law.'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_shows_artwork_shape" AS ENUM('square', 'wide');
  CREATE TYPE "public"."enum_shows_page_style" AS ENUM('standard', 'local');
  CREATE TYPE "public"."enum_shows_hero_player" AS ENUM('youtube', 'lightcast', 'none');
  ALTER TABLE "shows" ADD COLUMN "artwork_shape" "enum_shows_artwork_shape" DEFAULT 'square' NOT NULL;
  ALTER TABLE "shows" ADD COLUMN "page_style" "enum_shows_page_style" DEFAULT 'standard' NOT NULL;
  ALTER TABLE "shows" ADD COLUMN "hero_banner_id" integer;
  ALTER TABLE "shows" ADD COLUMN "hero_player" "enum_shows_hero_player" DEFAULT 'none';
  ALTER TABLE "site_settings" ADD COLUMN "footer_mission" jsonb;
  ALTER TABLE "site_settings" ADD COLUMN "nonprofit_note" jsonb;
  ALTER TABLE "shows" ADD CONSTRAINT "shows_hero_banner_id_media_id_fk" FOREIGN KEY ("hero_banner_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "shows_hero_banner_idx" ON "shows" USING btree ("hero_banner_id");`)

  // Footer (Plan 17): the old plain mission note becomes rich text; the 501(c)(3) statement is seeded.
  const r = await db.execute(sql`SELECT "footer_note" FROM "site_settings" LIMIT 1`)
  const note = (r.rows[0] as { footer_note?: string | null } | undefined)?.footer_note?.trim()
  if (note) await db.execute(sql`UPDATE "site_settings" SET "footer_mission" = ${JSON.stringify(textToLexical(note))}::jsonb WHERE "footer_mission" IS NULL`)
  await db.execute(sql`UPDATE "site_settings" SET "nonprofit_note" = ${JSON.stringify(textToLexical(NONPROFIT))}::jsonb WHERE "nonprofit_note" IS NULL`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shows" DROP CONSTRAINT "shows_hero_banner_id_media_id_fk";
  
  DROP INDEX "shows_hero_banner_idx";
  ALTER TABLE "shows" DROP COLUMN "artwork_shape";
  ALTER TABLE "shows" DROP COLUMN "page_style";
  ALTER TABLE "shows" DROP COLUMN "hero_banner_id";
  ALTER TABLE "shows" DROP COLUMN "hero_player";
  ALTER TABLE "site_settings" DROP COLUMN "footer_mission";
  ALTER TABLE "site_settings" DROP COLUMN "nonprofit_note";
  DROP TYPE "public"."enum_shows_artwork_shape";
  DROP TYPE "public"."enum_shows_page_style";
  DROP TYPE "public"."enum_shows_hero_player";`)
}
