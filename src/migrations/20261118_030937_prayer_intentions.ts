import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_intentions_display" AS ENUM('initials', 'first', 'firstLast', 'anonymous');
  CREATE TYPE "public"."enum_intentions_status" AS ENUM('new', 'approved', 'hidden');
  CREATE TYPE "public"."enum_intentions_email_status" AS ENUM('pending', 'sent', 'failed', 'skipped', 'notConfigured');
  CREATE TYPE "public"."enum_prayer_settings_daily_time" AS ENUM('00:00', '00:30', '01:00', '01:30', '02:00', '02:30', '03:00', '03:30', '04:00', '04:30', '05:00', '05:30', '06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00', '22:30', '23:00', '23:30');
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'prayer';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'prayer';
  CREATE TABLE "intentions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"first_name" varchar,
  	"last_name" varchar,
  	"display" "enum_intentions_display" DEFAULT 'firstLast' NOT NULL,
  	"intention" varchar NOT NULL,
  	"status" "enum_intentions_status" DEFAULT 'new' NOT NULL,
  	"approved_by_id" integer,
  	"approved_at" timestamp(3) with time zone,
  	"email_sent_to" jsonb,
  	"email_status" "enum_intentions_email_status" DEFAULT 'pending',
  	"email_error" varchar,
  	"email_attempts" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "prayer_settings_recipients" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"email" varchar NOT NULL,
  	"each_new" boolean DEFAULT true,
  	"daily" boolean DEFAULT true,
  	"paused" boolean DEFAULT false
  );
  
  CREATE TABLE "prayer_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"pause_all" boolean DEFAULT false,
  	"daily_on" boolean DEFAULT true,
  	"daily_time" "enum_prayer_settings_daily_time" DEFAULT '05:00' NOT NULL,
  	"daily_last_sent_at" timestamp(3) with time zone,
  	"daily_last_result" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "intentions_id" integer;
  ALTER TABLE "intentions" ADD CONSTRAINT "intentions_approved_by_id_users_id_fk" FOREIGN KEY ("approved_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prayer_settings_recipients" ADD CONSTRAINT "prayer_settings_recipients_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."prayer_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "intentions_status_idx" ON "intentions" USING btree ("status");
  CREATE INDEX "intentions_approved_by_idx" ON "intentions" USING btree ("approved_by_id");
  CREATE INDEX "intentions_email_status_idx" ON "intentions" USING btree ("email_status");
  CREATE INDEX "intentions_updated_at_idx" ON "intentions" USING btree ("updated_at");
  CREATE INDEX "intentions_created_at_idx" ON "intentions" USING btree ("created_at");
  CREATE INDEX "prayer_settings_recipients_order_idx" ON "prayer_settings_recipients" USING btree ("_order");
  CREATE INDEX "prayer_settings_recipients_parent_id_idx" ON "prayer_settings_recipients" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_intentions_fk" FOREIGN KEY ("intentions_id") REFERENCES "public"."intentions"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_intentions_id_idx" ON "payload_locked_documents_rels" USING btree ("intentions_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "intentions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "prayer_settings_recipients" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "prayer_settings" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "intentions" CASCADE;
  DROP TABLE "prayer_settings_recipients" CASCADE;
  DROP TABLE "prayer_settings" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_intentions_fk";
  
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'heartbeat', 'fetchEpisodes', 'importEwtn', 'formEmailRetry', 'purgeFormResponses');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'heartbeat', 'fetchEpisodes', 'importEwtn', 'formEmailRetry', 'purgeFormResponses');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";
  DROP INDEX "payload_locked_documents_rels_intentions_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "intentions_id";
  DROP TYPE "public"."enum_intentions_display";
  DROP TYPE "public"."enum_intentions_status";
  DROP TYPE "public"."enum_intentions_email_status";
  DROP TYPE "public"."enum_prayer_settings_daily_time";`)
}
