import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_shows_airtimes_days" AS ENUM('0', '1', '2', '3', '4', '5', '6');
  CREATE TYPE "public"."enum_shows_airtimes_start" AS ENUM('00:00', '00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45');
  CREATE TYPE "public"."enum_shows_airtimes_end" AS ENUM('00:15', '00:30', '00:45', '01:00', '01:15', '01:30', '01:45', '02:00', '02:15', '02:30', '02:45', '03:00', '03:15', '03:30', '03:45', '04:00', '04:15', '04:30', '04:45', '05:00', '05:15', '05:30', '05:45', '06:00', '06:15', '06:30', '06:45', '07:00', '07:15', '07:30', '07:45', '08:00', '08:15', '08:30', '08:45', '09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45', '13:00', '13:15', '13:30', '13:45', '14:00', '14:15', '14:30', '14:45', '15:00', '15:15', '15:30', '15:45', '16:00', '16:15', '16:30', '16:45', '17:00', '17:15', '17:30', '17:45', '18:00', '18:15', '18:30', '18:45', '19:00', '19:15', '19:30', '19:45', '20:00', '20:15', '20:30', '20:45', '21:00', '21:15', '21:30', '21:45', '22:00', '22:15', '22:30', '22:45', '23:00', '23:15', '23:30', '23:45', '24:00');
  CREATE TYPE "public"."enum_shows_airtimes_market" AS ENUM('both', 'br', 'nola');
  CREATE TABLE "shows_airtimes_days" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_shows_airtimes_days",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "shows_airtimes" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"start" "enum_shows_airtimes_start" NOT NULL,
  	"end" "enum_shows_airtimes_end" NOT NULL,
  	"market" "enum_shows_airtimes_market" DEFAULT 'both' NOT NULL,
  	"live" boolean DEFAULT false,
  	"video" boolean DEFAULT false,
  	"pledge_segment" boolean DEFAULT false,
  	"encore" boolean DEFAULT false,
  	"effective_from" timestamp(3) with time zone,
  	"effective_to" timestamp(3) with time zone
  );
  
  ALTER TABLE "shows_airtimes_days" ADD CONSTRAINT "shows_airtimes_days_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."shows_airtimes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "shows_airtimes" ADD CONSTRAINT "shows_airtimes_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."shows"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "shows_airtimes_days_order_idx" ON "shows_airtimes_days" USING btree ("order");
  CREATE INDEX "shows_airtimes_days_parent_idx" ON "shows_airtimes_days" USING btree ("parent_id");
  CREATE INDEX "shows_airtimes_order_idx" ON "shows_airtimes" USING btree ("_order");
  CREATE INDEX "shows_airtimes_parent_id_idx" ON "shows_airtimes" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "shows_airtimes_days" CASCADE;
  DROP TABLE "shows_airtimes" CASCADE;
  DROP TYPE "public"."enum_shows_airtimes_days";
  DROP TYPE "public"."enum_shows_airtimes_start";
  DROP TYPE "public"."enum_shows_airtimes_end";
  DROP TYPE "public"."enum_shows_airtimes_market";`)
}
