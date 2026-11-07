import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_shows_mysteries_set" AS ENUM('joyful', 'sorrowful', 'glorious', 'luminous');
  CREATE TYPE "public"."enum_shows_kind" AS ENUM('local', 'national');
  CREATE TYPE "public"."enum_shows_on_demand_source" AS ENUM('podbean', 'lightcast', 'youtube', 'none');
  CREATE TABLE "shows_mysteries" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"set" "enum_shows_mysteries_set",
  	"lightcast_item_id" varchar,
  	"audio_url" varchar
  );
  
  CREATE TABLE "shows_aliases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"alias" varchar NOT NULL
  );
  
  CREATE TABLE "shows" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"visible" boolean DEFAULT true,
  	"hosts" varchar,
  	"description" varchar,
  	"artwork_id" integer,
  	"artwork_url" varchar,
  	"kind" "enum_shows_kind" DEFAULT 'local' NOT NULL,
  	"on_demand_source" "enum_shows_on_demand_source" DEFAULT 'none' NOT NULL,
  	"external_url" varchar,
  	"podcast_rss_url" varchar,
  	"lightcast_vod_id" varchar,
  	"youtube_playlist_id" varchar,
  	"last_fetched_at" timestamp(3) with time zone,
  	"last_error" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "episodes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"show_id" integer NOT NULL,
  	"guid" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"published_at" timestamp(3) with time zone NOT NULL,
  	"audio_url" varchar,
  	"duration_sec" numeric,
  	"video_id" varchar,
  	"lightcast_item_id" varchar,
  	"artwork_url" varchar,
  	"summary" varchar,
  	"link" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "shows_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "episodes_id" integer;
  ALTER TABLE "shows_mysteries" ADD CONSTRAINT "shows_mysteries_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."shows"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "shows_aliases" ADD CONSTRAINT "shows_aliases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."shows"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "shows" ADD CONSTRAINT "shows_artwork_id_media_id_fk" FOREIGN KEY ("artwork_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "episodes" ADD CONSTRAINT "episodes_show_id_shows_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."shows"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "shows_mysteries_order_idx" ON "shows_mysteries" USING btree ("_order");
  CREATE INDEX "shows_mysteries_parent_id_idx" ON "shows_mysteries" USING btree ("_parent_id");
  CREATE INDEX "shows_aliases_order_idx" ON "shows_aliases" USING btree ("_order");
  CREATE INDEX "shows_aliases_parent_id_idx" ON "shows_aliases" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "shows_slug_idx" ON "shows" USING btree ("slug");
  CREATE INDEX "shows_artwork_idx" ON "shows" USING btree ("artwork_id");
  CREATE INDEX "shows_updated_at_idx" ON "shows" USING btree ("updated_at");
  CREATE INDEX "shows_created_at_idx" ON "shows" USING btree ("created_at");
  CREATE INDEX "episodes_show_idx" ON "episodes" USING btree ("show_id");
  CREATE INDEX "episodes_published_at_idx" ON "episodes" USING btree ("published_at");
  CREATE INDEX "episodes_updated_at_idx" ON "episodes" USING btree ("updated_at");
  CREATE INDEX "episodes_created_at_idx" ON "episodes" USING btree ("created_at");
  CREATE UNIQUE INDEX "show_guid_idx" ON "episodes" USING btree ("show_id","guid");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_shows_fk" FOREIGN KEY ("shows_id") REFERENCES "public"."shows"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_episodes_fk" FOREIGN KEY ("episodes_id") REFERENCES "public"."episodes"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_shows_id_idx" ON "payload_locked_documents_rels" USING btree ("shows_id");
  CREATE INDEX "payload_locked_documents_rels_episodes_id_idx" ON "payload_locked_documents_rels" USING btree ("episodes_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shows_mysteries" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "shows_aliases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "shows" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "episodes" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "shows_mysteries" CASCADE;
  DROP TABLE "shows_aliases" CASCADE;
  DROP TABLE "shows" CASCADE;
  DROP TABLE "episodes" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_shows_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_episodes_fk";
  
  DROP INDEX "payload_locked_documents_rels_shows_id_idx";
  DROP INDEX "payload_locked_documents_rels_episodes_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "shows_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "episodes_id";
  DROP TYPE "public"."enum_shows_mysteries_set";
  DROP TYPE "public"."enum_shows_kind";
  DROP TYPE "public"."enum_shows_on_demand_source";`)
}
