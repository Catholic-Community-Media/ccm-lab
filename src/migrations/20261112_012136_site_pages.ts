import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_secure_roles" AS ENUM('admin', 'editor', 'events', 'volunteer');
  CREATE TYPE "public"."enum_pages_kind" AS ENUM('page', 'secure');
  CREATE TYPE "public"."enum_pages_state" AS ENUM('inMenu', 'hidden', 'off');
  CREATE TYPE "public"."enum_pages_secure_mode" AS ENUM('staff', 'password');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_version_secure_roles" AS ENUM('admin', 'editor', 'events', 'volunteer');
  CREATE TYPE "public"."enum__pages_v_version_kind" AS ENUM('page', 'secure');
  CREATE TYPE "public"."enum__pages_v_version_state" AS ENUM('inMenu', 'hidden', 'off');
  CREATE TYPE "public"."enum__pages_v_version_secure_mode" AS ENUM('staff', 'password');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_menu_links_state" AS ENUM('inMenu', 'hidden');
  CREATE TYPE "public"."enum_system_pages_source" AS ENUM('fixed', 'show');
  CREATE TYPE "public"."enum_system_pages_state" AS ENUM('inMenu', 'hidden');
  CREATE TABLE "pages_aliases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"path" varchar
  );
  
  CREATE TABLE "pages_secure_roles" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_pages_secure_roles",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_pages_kind" DEFAULT 'page',
  	"menu_label" varchar,
  	"name" varchar,
  	"url" varchar,
  	"state" "enum_pages_state" DEFAULT 'off',
  	"banner_image_id" integer,
  	"show_heading" boolean DEFAULT true,
  	"search_description" varchar,
  	"tab_title" varchar,
  	"head_code" varchar,
  	"secure_mode" "enum_pages_secure_mode" DEFAULT 'staff',
  	"secure_password_hash" varchar,
  	"content" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_pages_v_version_aliases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"path" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_version_secure_roles" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__pages_v_version_secure_roles",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_kind" "enum__pages_v_version_kind" DEFAULT 'page',
  	"version_menu_label" varchar,
  	"version_name" varchar,
  	"version_url" varchar,
  	"version_state" "enum__pages_v_version_state" DEFAULT 'off',
  	"version_banner_image_id" integer,
  	"version_show_heading" boolean DEFAULT true,
  	"version_search_description" varchar,
  	"version_tab_title" varchar,
  	"version_head_code" varchar,
  	"version_secure_mode" "enum__pages_v_version_secure_mode" DEFAULT 'staff',
  	"version_secure_password_hash" varchar,
  	"version_content" jsonb,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "menu_links" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"href" varchar NOT NULL,
  	"state" "enum_menu_links_state" DEFAULT 'inMenu' NOT NULL,
  	"new_tab" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "system_pages_aliases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"path" varchar NOT NULL
  );
  
  CREATE TABLE "system_pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"route" varchar NOT NULL,
  	"source" "enum_system_pages_source" DEFAULT 'fixed',
  	"show_id" integer,
  	"menu_label" varchar NOT NULL,
  	"state" "enum_system_pages_state" DEFAULT 'hidden' NOT NULL,
  	"search_description" varchar,
  	"tab_title" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "media" ADD COLUMN "sizes_banner_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_banner_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_banner_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_banner_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_banner_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_banner_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_card_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_card_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_card_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_card_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_card_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_card_filename" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_thumb_url" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_thumb_width" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_thumb_height" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_thumb_mime_type" varchar;
  ALTER TABLE "media" ADD COLUMN "sizes_thumb_filesize" numeric;
  ALTER TABLE "media" ADD COLUMN "sizes_thumb_filename" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "pages_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "menu_links_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "system_pages_id" integer;
  ALTER TABLE "pages_aliases" ADD CONSTRAINT "pages_aliases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_secure_roles" ADD CONSTRAINT "pages_secure_roles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages" ADD CONSTRAINT "pages_banner_image_id_media_id_fk" FOREIGN KEY ("banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_version_aliases" ADD CONSTRAINT "_pages_v_version_aliases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_version_secure_roles" ADD CONSTRAINT "_pages_v_version_secure_roles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_version_banner_image_id_media_id_fk" FOREIGN KEY ("version_banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "system_pages_aliases" ADD CONSTRAINT "system_pages_aliases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."system_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "system_pages" ADD CONSTRAINT "system_pages_show_id_shows_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."shows"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_aliases_order_idx" ON "pages_aliases" USING btree ("_order");
  CREATE INDEX "pages_aliases_parent_id_idx" ON "pages_aliases" USING btree ("_parent_id");
  CREATE INDEX "pages_secure_roles_order_idx" ON "pages_secure_roles" USING btree ("order");
  CREATE INDEX "pages_secure_roles_parent_idx" ON "pages_secure_roles" USING btree ("parent_id");
  CREATE UNIQUE INDEX "pages_url_idx" ON "pages" USING btree ("url");
  CREATE INDEX "pages_banner_image_idx" ON "pages" USING btree ("banner_image_id");
  CREATE INDEX "pages_updated_at_idx" ON "pages" USING btree ("updated_at");
  CREATE INDEX "pages_created_at_idx" ON "pages" USING btree ("created_at");
  CREATE INDEX "pages__status_idx" ON "pages" USING btree ("_status");
  CREATE INDEX "_pages_v_version_aliases_order_idx" ON "_pages_v_version_aliases" USING btree ("_order");
  CREATE INDEX "_pages_v_version_aliases_parent_id_idx" ON "_pages_v_version_aliases" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_secure_roles_order_idx" ON "_pages_v_version_secure_roles" USING btree ("order");
  CREATE INDEX "_pages_v_version_secure_roles_parent_idx" ON "_pages_v_version_secure_roles" USING btree ("parent_id");
  CREATE INDEX "_pages_v_parent_idx" ON "_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version_url_idx" ON "_pages_v" USING btree ("version_url");
  CREATE INDEX "_pages_v_version_version_banner_image_idx" ON "_pages_v" USING btree ("version_banner_image_id");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_latest_idx" ON "_pages_v" USING btree ("latest");
  CREATE INDEX "menu_links_updated_at_idx" ON "menu_links" USING btree ("updated_at");
  CREATE INDEX "menu_links_created_at_idx" ON "menu_links" USING btree ("created_at");
  CREATE INDEX "system_pages_aliases_order_idx" ON "system_pages_aliases" USING btree ("_order");
  CREATE INDEX "system_pages_aliases_parent_id_idx" ON "system_pages_aliases" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "system_pages_route_idx" ON "system_pages" USING btree ("route");
  CREATE INDEX "system_pages_show_idx" ON "system_pages" USING btree ("show_id");
  CREATE INDEX "system_pages_updated_at_idx" ON "system_pages" USING btree ("updated_at");
  CREATE INDEX "system_pages_created_at_idx" ON "system_pages" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_menu_links_fk" FOREIGN KEY ("menu_links_id") REFERENCES "public"."menu_links"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_system_pages_fk" FOREIGN KEY ("system_pages_id") REFERENCES "public"."system_pages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "media_sizes_banner_sizes_banner_filename_idx" ON "media" USING btree ("sizes_banner_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_thumb_sizes_thumb_filename_idx" ON "media" USING btree ("sizes_thumb_filename");
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("pages_id");
  CREATE INDEX "payload_locked_documents_rels_menu_links_id_idx" ON "payload_locked_documents_rels" USING btree ("menu_links_id");
  CREATE INDEX "payload_locked_documents_rels_system_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("system_pages_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_aliases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_secure_roles" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_version_aliases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_version_secure_roles" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "menu_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "system_pages_aliases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "system_pages" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "pages_aliases" CASCADE;
  DROP TABLE "pages_secure_roles" CASCADE;
  DROP TABLE "pages" CASCADE;
  DROP TABLE "_pages_v_version_aliases" CASCADE;
  DROP TABLE "_pages_v_version_secure_roles" CASCADE;
  DROP TABLE "_pages_v" CASCADE;
  DROP TABLE "menu_links" CASCADE;
  DROP TABLE "system_pages_aliases" CASCADE;
  DROP TABLE "system_pages" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_pages_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_menu_links_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_system_pages_fk";
  
  DROP INDEX "media_sizes_banner_sizes_banner_filename_idx";
  DROP INDEX "media_sizes_card_sizes_card_filename_idx";
  DROP INDEX "media_sizes_thumb_sizes_thumb_filename_idx";
  DROP INDEX "payload_locked_documents_rels_pages_id_idx";
  DROP INDEX "payload_locked_documents_rels_menu_links_id_idx";
  DROP INDEX "payload_locked_documents_rels_system_pages_id_idx";
  ALTER TABLE "media" DROP COLUMN "sizes_banner_url";
  ALTER TABLE "media" DROP COLUMN "sizes_banner_width";
  ALTER TABLE "media" DROP COLUMN "sizes_banner_height";
  ALTER TABLE "media" DROP COLUMN "sizes_banner_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_banner_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_banner_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_card_url";
  ALTER TABLE "media" DROP COLUMN "sizes_card_width";
  ALTER TABLE "media" DROP COLUMN "sizes_card_height";
  ALTER TABLE "media" DROP COLUMN "sizes_card_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_card_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_card_filename";
  ALTER TABLE "media" DROP COLUMN "sizes_thumb_url";
  ALTER TABLE "media" DROP COLUMN "sizes_thumb_width";
  ALTER TABLE "media" DROP COLUMN "sizes_thumb_height";
  ALTER TABLE "media" DROP COLUMN "sizes_thumb_mime_type";
  ALTER TABLE "media" DROP COLUMN "sizes_thumb_filesize";
  ALTER TABLE "media" DROP COLUMN "sizes_thumb_filename";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "pages_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "menu_links_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "system_pages_id";
  DROP TYPE "public"."enum_pages_secure_roles";
  DROP TYPE "public"."enum_pages_kind";
  DROP TYPE "public"."enum_pages_state";
  DROP TYPE "public"."enum_pages_secure_mode";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum__pages_v_version_secure_roles";
  DROP TYPE "public"."enum__pages_v_version_kind";
  DROP TYPE "public"."enum__pages_v_version_state";
  DROP TYPE "public"."enum__pages_v_version_secure_mode";
  DROP TYPE "public"."enum__pages_v_version_status";
  DROP TYPE "public"."enum_menu_links_state";
  DROP TYPE "public"."enum_system_pages_source";
  DROP TYPE "public"."enum_system_pages_state";`)
}
