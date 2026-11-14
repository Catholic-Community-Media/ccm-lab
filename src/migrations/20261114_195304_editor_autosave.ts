import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" ADD COLUMN "editor_autosave" boolean DEFAULT false;
  ALTER TABLE "_pages_v" ADD COLUMN "version_editor_autosave" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages" DROP COLUMN "editor_autosave";
  ALTER TABLE "_pages_v" DROP COLUMN "version_editor_autosave";`)
}
