import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_schedule_slots_days" AS ENUM('0', '1', '2', '3', '4', '5', '6');
  CREATE TYPE "public"."enum_schedule_slots_start" AS ENUM('00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45');
  CREATE TYPE "public"."enum_schedule_slots_end" AS ENUM('00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45', '24:00');
  CREATE TYPE "public"."enum_schedule_slots_market" AS ENUM('both', 'br', 'nola');
  CREATE TYPE "public"."enum_schedule_overrides_start" AS ENUM('00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45');
  CREATE TYPE "public"."enum_schedule_overrides_end" AS ENUM('00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45', '24:00');
  CREATE TYPE "public"."enum_schedule_overrides_market" AS ENUM('both', 'br', 'nola');
  CREATE TABLE "schedule_slots_days" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_schedule_slots_days",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "schedule_slots" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"start" "enum_schedule_slots_start" NOT NULL,
  	"end" "enum_schedule_slots_end" NOT NULL,
  	"market" "enum_schedule_slots_market" DEFAULT 'both' NOT NULL,
  	"title" varchar NOT NULL,
  	"show_id" integer,
  	"host" varchar,
  	"video" boolean DEFAULT false,
  	"pledge_segment" boolean DEFAULT false,
  	"effective_from" timestamp(3) with time zone,
  	"effective_to" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "schedule_overrides" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"start" "enum_schedule_overrides_start" NOT NULL,
  	"end" "enum_schedule_overrides_end" NOT NULL,
  	"market" "enum_schedule_overrides_market" DEFAULT 'both' NOT NULL,
  	"title" varchar NOT NULL,
  	"show_id" integer,
  	"host" varchar,
  	"video" boolean DEFAULT false,
  	"pledge_segment" boolean DEFAULT false,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "ewtn_schedule" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"imported_at" timestamp(3) with time zone,
  	"last_attempt_at" timestamp(3) with time zone,
  	"last_error" varchar,
  	"consecutive_failures" numeric DEFAULT 0,
  	"entry_count" numeric,
  	"entries" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "schedule_slots_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "schedule_overrides_id" integer;
  ALTER TABLE "schedule_slots_days" ADD CONSTRAINT "schedule_slots_days_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."schedule_slots"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "schedule_slots" ADD CONSTRAINT "schedule_slots_show_id_shows_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."shows"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "schedule_overrides" ADD CONSTRAINT "schedule_overrides_show_id_shows_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."shows"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "schedule_slots_days_order_idx" ON "schedule_slots_days" USING btree ("order");
  CREATE INDEX "schedule_slots_days_parent_idx" ON "schedule_slots_days" USING btree ("parent_id");
  CREATE INDEX "schedule_slots_show_idx" ON "schedule_slots" USING btree ("show_id");
  CREATE INDEX "schedule_slots_updated_at_idx" ON "schedule_slots" USING btree ("updated_at");
  CREATE INDEX "schedule_slots_created_at_idx" ON "schedule_slots" USING btree ("created_at");
  CREATE INDEX "schedule_overrides_date_idx" ON "schedule_overrides" USING btree ("date");
  CREATE INDEX "schedule_overrides_show_idx" ON "schedule_overrides" USING btree ("show_id");
  CREATE INDEX "schedule_overrides_updated_at_idx" ON "schedule_overrides" USING btree ("updated_at");
  CREATE INDEX "schedule_overrides_created_at_idx" ON "schedule_overrides" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_schedule_slots_fk" FOREIGN KEY ("schedule_slots_id") REFERENCES "public"."schedule_slots"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_schedule_overrides_fk" FOREIGN KEY ("schedule_overrides_id") REFERENCES "public"."schedule_overrides"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_schedule_slots_id_idx" ON "payload_locked_documents_rels" USING btree ("schedule_slots_id");
  CREATE INDEX "payload_locked_documents_rels_schedule_overrides_id_idx" ON "payload_locked_documents_rels" USING btree ("schedule_overrides_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "schedule_slots_days" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "schedule_slots" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "schedule_overrides" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "ewtn_schedule" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "schedule_slots_days" CASCADE;
  DROP TABLE "schedule_slots" CASCADE;
  DROP TABLE "schedule_overrides" CASCADE;
  DROP TABLE "ewtn_schedule" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_schedule_slots_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_schedule_overrides_fk";
  
  DROP INDEX "payload_locked_documents_rels_schedule_slots_id_idx";
  DROP INDEX "payload_locked_documents_rels_schedule_overrides_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "schedule_slots_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "schedule_overrides_id";
  DROP TYPE "public"."enum_schedule_slots_days";
  DROP TYPE "public"."enum_schedule_slots_start";
  DROP TYPE "public"."enum_schedule_slots_end";
  DROP TYPE "public"."enum_schedule_slots_market";
  DROP TYPE "public"."enum_schedule_overrides_start";
  DROP TYPE "public"."enum_schedule_overrides_end";
  DROP TYPE "public"."enum_schedule_overrides_market";`)
}
