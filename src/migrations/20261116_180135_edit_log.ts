import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_edit_log_target" AS ENUM('page', 'show', 'announcement');
  CREATE TYPE "public"."enum_edit_log_action" AS ENUM('draft', 'publish', 'autosave');
  CREATE TABLE "edit_log" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer,
  	"target" "enum_edit_log_target" NOT NULL,
  	"target_id" numeric,
  	"label" varchar NOT NULL,
  	"action" "enum_edit_log_action" NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "edit_log_id" integer;
  ALTER TABLE "edit_log" ADD CONSTRAINT "edit_log_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "edit_log_user_idx" ON "edit_log" USING btree ("user_id");
  CREATE INDEX "edit_log_target_id_idx" ON "edit_log" USING btree ("target_id");
  CREATE INDEX "edit_log_updated_at_idx" ON "edit_log" USING btree ("updated_at");
  CREATE INDEX "edit_log_created_at_idx" ON "edit_log" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_edit_log_fk" FOREIGN KEY ("edit_log_id") REFERENCES "public"."edit_log"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_edit_log_id_idx" ON "payload_locked_documents_rels" USING btree ("edit_log_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_edit_log_fk";
  ALTER TABLE "edit_log" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "edit_log" CASCADE;
  
  DROP INDEX "payload_locked_documents_rels_edit_log_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "edit_log_id";
  DROP TYPE "public"."enum_edit_log_target";
  DROP TYPE "public"."enum_edit_log_action";`)
}
