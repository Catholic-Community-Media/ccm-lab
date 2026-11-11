import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "networks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"attribution_name" varchar,
  	"website" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "shows" ADD COLUMN "network_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "networks_id" integer;
  CREATE UNIQUE INDEX "networks_name_idx" ON "networks" USING btree ("name");
  CREATE UNIQUE INDEX "networks_slug_idx" ON "networks" USING btree ("slug");
  CREATE INDEX "networks_updated_at_idx" ON "networks" USING btree ("updated_at");
  CREATE INDEX "networks_created_at_idx" ON "networks" USING btree ("created_at");
  ALTER TABLE "shows" ADD CONSTRAINT "shows_network_id_networks_id_fk" FOREIGN KEY ("network_id") REFERENCES "public"."networks"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_networks_fk" FOREIGN KEY ("networks_id") REFERENCES "public"."networks"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "shows_network_idx" ON "shows" USING btree ("network_id");
  CREATE INDEX "payload_locked_documents_rels_networks_id_idx" ON "payload_locked_documents_rels" USING btree ("networks_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "networks" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "networks" CASCADE;
  ALTER TABLE "shows" DROP CONSTRAINT "shows_network_id_networks_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_networks_fk";
  
  DROP INDEX "shows_network_idx";
  DROP INDEX "payload_locked_documents_rels_networks_id_idx";
  ALTER TABLE "shows" DROP COLUMN "network_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "networks_id";`)
}
