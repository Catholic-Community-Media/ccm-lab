import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_forms_keep_responses" AS ENUM('6m', '1y', '2y', 'forever');
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'purgeFormResponses';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'purgeFormResponses';
  ALTER TABLE "forms" ADD COLUMN "keep_responses" "enum_forms_keep_responses" DEFAULT '1y' NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'heartbeat', 'fetchEpisodes', 'importEwtn', 'formEmailRetry');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'heartbeat', 'fetchEpisodes', 'importEwtn', 'formEmailRetry');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";
  ALTER TABLE "forms" DROP COLUMN "keep_responses";
  DROP TYPE "public"."enum_forms_keep_responses";`)
}
