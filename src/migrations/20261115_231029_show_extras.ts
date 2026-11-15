import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "show_extras" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"show_id" integer NOT NULL,
  	"layout" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "show_extras_id" integer;
  ALTER TABLE "show_extras" ADD CONSTRAINT "show_extras_show_id_shows_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."shows"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "show_extras_show_idx" ON "show_extras" USING btree ("show_id");
  CREATE INDEX "show_extras_updated_at_idx" ON "show_extras" USING btree ("updated_at");
  CREATE INDEX "show_extras_created_at_idx" ON "show_extras" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_show_extras_fk" FOREIGN KEY ("show_extras_id") REFERENCES "public"."show_extras"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_show_extras_id_idx" ON "payload_locked_documents_rels" USING btree ("show_extras_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "show_extras" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "show_extras" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_show_extras_fk";
  
  DROP INDEX "payload_locked_documents_rels_show_extras_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "show_extras_id";`)
}
