import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN "affiliate_badge_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "affiliate_href" varchar DEFAULT 'https://www.ewtn.com/radio';
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_affiliate_badge_id_media_id_fk" FOREIGN KEY ("affiliate_badge_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "site_settings_affiliate_badge_idx" ON "site_settings" USING btree ("affiliate_badge_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP CONSTRAINT "site_settings_affiliate_badge_id_media_id_fk";
  
  DROP INDEX "site_settings_affiliate_badge_idx";
  ALTER TABLE "site_settings" DROP COLUMN "affiliate_badge_id";
  ALTER TABLE "site_settings" DROP COLUMN "affiliate_href";`)
}
