import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_events_submitter_sponsor" AS ENUM('diocese', 'parish', 'apostolate', 'private', 'other');
  CREATE TYPE "public"."enum_events_kind" AS ENUM('community', 'ccm');
  CREATE TYPE "public"."enum_events_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_events_repeat" AS ENUM('none', 'weekly', 'monthlyWeekday', 'monthlyDate');
  CREATE TYPE "public"."enum_events_state" AS ENUM('AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY');
  CREATE TYPE "public"."enum_events_register" AS ENUM('link', 'zeffy', 'form');
  CREATE TYPE "public"."enum_events_source" AS ENUM('staff', 'submission');
  CREATE TYPE "public"."enum_events_email_status" AS ENUM('pending', 'sent', 'failed', 'skipped', 'notConfigured');
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'events';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'events';
  CREATE TABLE "events_skip_dates" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"date" timestamp(3) with time zone
  );
  
  CREATE TABLE "events_submitter_sponsor" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_events_submitter_sponsor",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"kind" "enum_events_kind" DEFAULT 'community' NOT NULL,
  	"status" "enum_events_status" DEFAULT 'draft' NOT NULL,
  	"start" timestamp(3) with time zone NOT NULL,
  	"end" timestamp(3) with time zone NOT NULL,
  	"all_day" boolean DEFAULT false,
  	"repeat" "enum_events_repeat" DEFAULT 'none',
  	"repeat_until" timestamp(3) with time zone,
  	"annual" boolean DEFAULT false,
  	"location" varchar,
  	"city" varchar,
  	"state" "enum_events_state" DEFAULT 'LA',
  	"zip" varchar,
  	"summary" varchar,
  	"description" jsonb,
  	"image_id" integer,
  	"submitted_file_id" integer,
  	"register" "enum_events_register" DEFAULT 'link',
  	"registration_url" varchar,
  	"zeffy_url" varchar,
  	"rsvp_form_id" integer,
  	"more_info_page_id" integer,
  	"featured" boolean DEFAULT false,
  	"feature_until" timestamp(3) with time zone,
  	"slug" varchar,
  	"needs_date" boolean DEFAULT false,
  	"source" "enum_events_source" DEFAULT 'staff',
  	"detached_from_id" integer,
  	"submitter_first_name" varchar,
  	"submitter_last_name" varchar,
  	"submitter_email" varchar,
  	"submitter_phone" varchar,
  	"submitter_submitted_at" timestamp(3) with time zone,
  	"email_status" "enum_events_email_status",
  	"email_error" varchar,
  	"email_attempts" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "event_files" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"event_id" integer,
  	"prefix" varchar DEFAULT 'event-files',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "event_settings_recipients" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"email" varchar NOT NULL
  );
  
  CREATE TABLE "event_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"intro" varchar DEFAULT 'Tell us about your Catholic event and we’ll add it to our community calendar.',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "events_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "event_files_id" integer;
  ALTER TABLE "events_skip_dates" ADD CONSTRAINT "events_skip_dates_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_submitter_sponsor" ADD CONSTRAINT "events_submitter_sponsor_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events" ADD CONSTRAINT "events_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "events" ADD CONSTRAINT "events_submitted_file_id_event_files_id_fk" FOREIGN KEY ("submitted_file_id") REFERENCES "public"."event_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "events" ADD CONSTRAINT "events_rsvp_form_id_forms_id_fk" FOREIGN KEY ("rsvp_form_id") REFERENCES "public"."forms"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "events" ADD CONSTRAINT "events_more_info_page_id_pages_id_fk" FOREIGN KEY ("more_info_page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "events" ADD CONSTRAINT "events_detached_from_id_events_id_fk" FOREIGN KEY ("detached_from_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "event_files" ADD CONSTRAINT "event_files_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "event_settings_recipients" ADD CONSTRAINT "event_settings_recipients_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."event_settings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "events_skip_dates_order_idx" ON "events_skip_dates" USING btree ("_order");
  CREATE INDEX "events_skip_dates_parent_id_idx" ON "events_skip_dates" USING btree ("_parent_id");
  CREATE INDEX "events_submitter_sponsor_order_idx" ON "events_submitter_sponsor" USING btree ("order");
  CREATE INDEX "events_submitter_sponsor_parent_idx" ON "events_submitter_sponsor" USING btree ("parent_id");
  CREATE INDEX "events_status_idx" ON "events" USING btree ("status");
  CREATE INDEX "events_start_idx" ON "events" USING btree ("start");
  CREATE INDEX "events_image_idx" ON "events" USING btree ("image_id");
  CREATE INDEX "events_submitted_file_idx" ON "events" USING btree ("submitted_file_id");
  CREATE INDEX "events_rsvp_form_idx" ON "events" USING btree ("rsvp_form_id");
  CREATE INDEX "events_more_info_page_idx" ON "events" USING btree ("more_info_page_id");
  CREATE UNIQUE INDEX "events_slug_idx" ON "events" USING btree ("slug");
  CREATE INDEX "events_detached_from_idx" ON "events" USING btree ("detached_from_id");
  CREATE INDEX "events_email_status_idx" ON "events" USING btree ("email_status");
  CREATE INDEX "events_updated_at_idx" ON "events" USING btree ("updated_at");
  CREATE INDEX "events_created_at_idx" ON "events" USING btree ("created_at");
  CREATE INDEX "event_files_event_idx" ON "event_files" USING btree ("event_id");
  CREATE INDEX "event_files_updated_at_idx" ON "event_files" USING btree ("updated_at");
  CREATE INDEX "event_files_created_at_idx" ON "event_files" USING btree ("created_at");
  CREATE UNIQUE INDEX "event_files_filename_idx" ON "event_files" USING btree ("filename");
  CREATE INDEX "event_settings_recipients_order_idx" ON "event_settings_recipients" USING btree ("_order");
  CREATE INDEX "event_settings_recipients_parent_id_idx" ON "event_settings_recipients" USING btree ("_parent_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_events_fk" FOREIGN KEY ("events_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_event_files_fk" FOREIGN KEY ("event_files_id") REFERENCES "public"."event_files"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_events_id_idx" ON "payload_locked_documents_rels" USING btree ("events_id");
  CREATE INDEX "payload_locked_documents_rels_event_files_id_idx" ON "payload_locked_documents_rels" USING btree ("event_files_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "events_skip_dates" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_submitter_sponsor" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "event_files" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "event_settings_recipients" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "event_settings" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "events_skip_dates" CASCADE;
  DROP TABLE "events_submitter_sponsor" CASCADE;
  DROP TABLE "events" CASCADE;
  DROP TABLE "event_files" CASCADE;
  DROP TABLE "event_settings_recipients" CASCADE;
  DROP TABLE "event_settings" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_events_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_event_files_fk";
  
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'heartbeat', 'fetchEpisodes', 'importEwtn', 'formEmailRetry', 'purgeFormResponses', 'prayer');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'heartbeat', 'fetchEpisodes', 'importEwtn', 'formEmailRetry', 'purgeFormResponses', 'prayer');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";
  DROP INDEX "payload_locked_documents_rels_events_id_idx";
  DROP INDEX "payload_locked_documents_rels_event_files_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "events_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "event_files_id";
  DROP TYPE "public"."enum_events_submitter_sponsor";
  DROP TYPE "public"."enum_events_kind";
  DROP TYPE "public"."enum_events_status";
  DROP TYPE "public"."enum_events_repeat";
  DROP TYPE "public"."enum_events_state";
  DROP TYPE "public"."enum_events_register";
  DROP TYPE "public"."enum_events_source";
  DROP TYPE "public"."enum_events_email_status";`)
}
