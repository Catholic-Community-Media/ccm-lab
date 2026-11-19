import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "markets" ADD COLUMN "music_enabled" boolean DEFAULT true;
  ALTER TABLE "markets" ADD COLUMN "music_name" varchar DEFAULT 'overflowFM';
  ALTER TABLE "markets" ADD COLUMN "music_tagline" varchar DEFAULT 'Contemporary Catholic & Sacred Music Mix';
  ALTER TABLE "markets" ADD COLUMN "music_stream_url" varchar DEFAULT 'https://ccr.streamguys1.com/overflow';
  ALTER TABLE "markets" ADD COLUMN "music_artwork_id" integer;
  ALTER TABLE "markets" ADD CONSTRAINT "markets_music_artwork_id_media_id_fk" FOREIGN KEY ("music_artwork_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "markets_music_music_artwork_idx" ON "markets" USING btree ("music_artwork_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "markets" DROP CONSTRAINT "markets_music_artwork_id_media_id_fk";
  
  DROP INDEX "markets_music_music_artwork_idx";
  ALTER TABLE "markets" DROP COLUMN "music_enabled";
  ALTER TABLE "markets" DROP COLUMN "music_name";
  ALTER TABLE "markets" DROP COLUMN "music_tagline";
  ALTER TABLE "markets" DROP COLUMN "music_stream_url";
  ALTER TABLE "markets" DROP COLUMN "music_artwork_id";`)
}
