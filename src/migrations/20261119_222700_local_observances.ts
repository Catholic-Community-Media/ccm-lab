import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_local_observances_rank" AS ENUM('solemnity', 'feast', 'memorial', 'optional');
  CREATE TYPE "public"."enum_local_observances_where" AS ENUM('Province of New Orleans', 'Archdiocese of New Orleans', 'Diocese of Baton Rouge', 'Louisiana');
  CREATE TYPE "public"."enum_local_observances_color" AS ENUM('white', 'red', 'violet', 'rose', 'green');
  CREATE TABLE "local_observances" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"month" numeric NOT NULL,
  	"day" numeric NOT NULL,
  	"rank" "enum_local_observances_rank" DEFAULT 'memorial' NOT NULL,
  	"where" "enum_local_observances_where" NOT NULL,
  	"color" "enum_local_observances_color",
  	"note" varchar,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "local_observances_id" integer;
  CREATE INDEX "local_observances_updated_at_idx" ON "local_observances" USING btree ("updated_at");
  CREATE INDEX "local_observances_created_at_idx" ON "local_observances" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_local_observances_fk" FOREIGN KEY ("local_observances_id") REFERENCES "public"."local_observances"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_local_observances_id_idx" ON "payload_locked_documents_rels" USING btree ("local_observances_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "local_observances" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "local_observances" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_local_observances_fk";
  
  DROP INDEX "payload_locked_documents_rels_local_observances_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "local_observances_id";
  DROP TYPE "public"."enum_local_observances_rank";
  DROP TYPE "public"."enum_local_observances_where";
  DROP TYPE "public"."enum_local_observances_color";`)
}
