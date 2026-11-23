import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pledge_drives_day_overrides_segments_start" AS ENUM('00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45', '24:00');
  CREATE TYPE "public"."enum_pledge_drives_day_overrides_segments_end" AS ENUM('00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45', '24:00');
  CREATE TYPE "public"."enum_pledge_drives_live_block_start" AS ENUM('00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45', '24:00');
  CREATE TYPE "public"."enum_pledge_drives_live_block_end" AS ENUM('00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45', '24:00');
  CREATE TYPE "public"."enum_pledge_drives_thank_you" AS ENUM('auto', 'on', 'off');
  CREATE TYPE "public"."enum_pledge_drives_drive_override" AS ENUM('auto', 'off');
  CREATE TYPE "public"."enum_pledge_drives_live_override" AS ENUM('auto', 'live', 'off');
  CREATE TYPE "public"."enum_pledge_shoutouts_tier" AS ENUM('none', '100', '365', '500', '1000');
  CREATE TYPE "public"."enum_pledge_shoutouts_status" AS ENUM('new', 'approved', 'hidden');
  CREATE TYPE "public"."enum_pledge_matches_override" AS ENUM('auto', 'on', 'off');
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'pledge';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'pledge';
  CREATE TABLE "pledge_drives_clubs" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"zeffy_url" varchar,
  	"new_members" numeric DEFAULT 0
  );
  
  CREATE TABLE "pledge_drives_day_overrides_segments" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"start" "enum_pledge_drives_day_overrides_segments_start" DEFAULT '07:00' NOT NULL,
  	"end" "enum_pledge_drives_day_overrides_segments_end" DEFAULT '10:00' NOT NULL
  );
  
  CREATE TABLE "pledge_drives_day_overrides" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "pledge_drives" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"start_date" timestamp(3) with time zone NOT NULL,
  	"end_date" timestamp(3) with time zone NOT NULL,
  	"goal" numeric DEFAULT 25000 NOT NULL,
  	"total" numeric DEFAULT 0,
  	"gift_count" numeric DEFAULT 0,
  	"zeffy_url" varchar,
  	"live_block_start" "enum_pledge_drives_live_block_start" DEFAULT '07:00' NOT NULL,
  	"live_block_end" "enum_pledge_drives_live_block_end" DEFAULT '10:00' NOT NULL,
  	"phone_br" varchar,
  	"phone_nola" varchar,
  	"passcode_hash" varchar,
  	"thank_you" "enum_pledge_drives_thank_you" DEFAULT 'auto',
  	"thank_you_days" numeric DEFAULT 7,
  	"drive_override" "enum_pledge_drives_drive_override" DEFAULT 'auto',
  	"drive_override_at" timestamp(3) with time zone,
  	"drive_override_by" varchar,
  	"live_override" "enum_pledge_drives_live_override" DEFAULT 'auto',
  	"live_until" timestamp(3) with time zone,
  	"live_override_at" timestamp(3) with time zone,
  	"live_override_by" varchar,
  	"numbers_updated_at" timestamp(3) with time zone,
  	"numbers_updated_by" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "pledge_shoutouts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"drive_id" integer NOT NULL,
  	"first_name" varchar NOT NULL,
  	"place" varchar,
  	"tier" "enum_pledge_shoutouts_tier" DEFAULT 'none' NOT NULL,
  	"club" varchar,
  	"note" varchar,
  	"anonymous" boolean DEFAULT false,
  	"status" "enum_pledge_shoutouts_status" DEFAULT 'new' NOT NULL,
  	"approved_by_id" integer,
  	"approved_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "pledge_matches" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"drive_id" integer NOT NULL,
  	"sponsor" varchar NOT NULL,
  	"amount" numeric NOT NULL,
  	"start" timestamp(3) with time zone NOT NULL,
  	"end" timestamp(3) with time zone NOT NULL,
  	"override" "enum_pledge_matches_override" DEFAULT 'auto',
  	"override_until" timestamp(3) with time zone,
  	"override_at" timestamp(3) with time zone,
  	"override_by" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "users" ADD COLUMN "pledge_access" boolean DEFAULT false;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "pledge_drives_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "pledge_shoutouts_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "pledge_matches_id" integer;
  ALTER TABLE "pledge_drives_clubs" ADD CONSTRAINT "pledge_drives_clubs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pledge_drives"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pledge_drives_day_overrides_segments" ADD CONSTRAINT "pledge_drives_day_overrides_segments_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pledge_drives_day_overrides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pledge_drives_day_overrides" ADD CONSTRAINT "pledge_drives_day_overrides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pledge_drives"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pledge_shoutouts" ADD CONSTRAINT "pledge_shoutouts_drive_id_pledge_drives_id_fk" FOREIGN KEY ("drive_id") REFERENCES "public"."pledge_drives"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pledge_shoutouts" ADD CONSTRAINT "pledge_shoutouts_approved_by_id_users_id_fk" FOREIGN KEY ("approved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pledge_matches" ADD CONSTRAINT "pledge_matches_drive_id_pledge_drives_id_fk" FOREIGN KEY ("drive_id") REFERENCES "public"."pledge_drives"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pledge_drives_clubs_order_idx" ON "pledge_drives_clubs" USING btree ("_order");
  CREATE INDEX "pledge_drives_clubs_parent_id_idx" ON "pledge_drives_clubs" USING btree ("_parent_id");
  CREATE INDEX "pledge_drives_day_overrides_segments_order_idx" ON "pledge_drives_day_overrides_segments" USING btree ("_order");
  CREATE INDEX "pledge_drives_day_overrides_segments_parent_id_idx" ON "pledge_drives_day_overrides_segments" USING btree ("_parent_id");
  CREATE INDEX "pledge_drives_day_overrides_order_idx" ON "pledge_drives_day_overrides" USING btree ("_order");
  CREATE INDEX "pledge_drives_day_overrides_parent_id_idx" ON "pledge_drives_day_overrides" USING btree ("_parent_id");
  CREATE INDEX "pledge_drives_updated_at_idx" ON "pledge_drives" USING btree ("updated_at");
  CREATE INDEX "pledge_drives_created_at_idx" ON "pledge_drives" USING btree ("created_at");
  CREATE INDEX "pledge_shoutouts_drive_idx" ON "pledge_shoutouts" USING btree ("drive_id");
  CREATE INDEX "pledge_shoutouts_status_idx" ON "pledge_shoutouts" USING btree ("status");
  CREATE INDEX "pledge_shoutouts_approved_by_idx" ON "pledge_shoutouts" USING btree ("approved_by_id");
  CREATE INDEX "pledge_shoutouts_updated_at_idx" ON "pledge_shoutouts" USING btree ("updated_at");
  CREATE INDEX "pledge_shoutouts_created_at_idx" ON "pledge_shoutouts" USING btree ("created_at");
  CREATE INDEX "pledge_matches_drive_idx" ON "pledge_matches" USING btree ("drive_id");
  CREATE INDEX "pledge_matches_updated_at_idx" ON "pledge_matches" USING btree ("updated_at");
  CREATE INDEX "pledge_matches_created_at_idx" ON "pledge_matches" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pledge_drives_fk" FOREIGN KEY ("pledge_drives_id") REFERENCES "public"."pledge_drives"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pledge_shoutouts_fk" FOREIGN KEY ("pledge_shoutouts_id") REFERENCES "public"."pledge_shoutouts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pledge_matches_fk" FOREIGN KEY ("pledge_matches_id") REFERENCES "public"."pledge_matches"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_pledge_drives_id_idx" ON "payload_locked_documents_rels" USING btree ("pledge_drives_id");
  CREATE INDEX "payload_locked_documents_rels_pledge_shoutouts_id_idx" ON "payload_locked_documents_rels" USING btree ("pledge_shoutouts_id");
  CREATE INDEX "payload_locked_documents_rels_pledge_matches_id_idx" ON "payload_locked_documents_rels" USING btree ("pledge_matches_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pledge_drives_clubs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pledge_drives_day_overrides_segments" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pledge_drives_day_overrides" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pledge_drives" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pledge_shoutouts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pledge_matches" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "pledge_drives_clubs" CASCADE;
  DROP TABLE "pledge_drives_day_overrides_segments" CASCADE;
  DROP TABLE "pledge_drives_day_overrides" CASCADE;
  DROP TABLE "pledge_drives" CASCADE;
  DROP TABLE "pledge_shoutouts" CASCADE;
  DROP TABLE "pledge_matches" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_pledge_drives_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_pledge_shoutouts_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_pledge_matches_fk";
  
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'heartbeat', 'fetchEpisodes', 'importEwtn', 'formEmailRetry', 'purgeFormResponses', 'prayer', 'events', 'news');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'heartbeat', 'fetchEpisodes', 'importEwtn', 'formEmailRetry', 'purgeFormResponses', 'prayer', 'events', 'news');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";
  DROP INDEX "payload_locked_documents_rels_pledge_drives_id_idx";
  DROP INDEX "payload_locked_documents_rels_pledge_shoutouts_id_idx";
  DROP INDEX "payload_locked_documents_rels_pledge_matches_id_idx";
  ALTER TABLE "users" DROP COLUMN "pledge_access";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "pledge_drives_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "pledge_shoutouts_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "pledge_matches_id";
  DROP TYPE "public"."enum_pledge_drives_day_overrides_segments_start";
  DROP TYPE "public"."enum_pledge_drives_day_overrides_segments_end";
  DROP TYPE "public"."enum_pledge_drives_live_block_start";
  DROP TYPE "public"."enum_pledge_drives_live_block_end";
  DROP TYPE "public"."enum_pledge_drives_thank_you";
  DROP TYPE "public"."enum_pledge_drives_drive_override";
  DROP TYPE "public"."enum_pledge_drives_live_override";
  DROP TYPE "public"."enum_pledge_shoutouts_tier";
  DROP TYPE "public"."enum_pledge_shoutouts_status";
  DROP TYPE "public"."enum_pledge_matches_override";`)
}
