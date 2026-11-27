// Nightly pg_dump of the database → R2 s3://ccm-lab-backups/db/ (14-day lifecycle rule there).
// Run by ccm-backup.timer from /srv/ccm/app (droplet) or com.cdecker.ccm-backup (MoonUnitAlpha); reads .env.production.
import { execFileSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const BUCKET = 'ccm-lab-backups'
// BACKUP_FILE lets the interim MoonUnitAlpha lab use the same script.
const FILE = process.env.BACKUP_FILE || '/srv/ccm/backups/latest.dump'

/** R2 object key for a dump taken at `date` (UTC, minute precision). */
export function backupKey(date) {
  return `db/ccm-droplet-${date.toISOString().slice(0, 16).replace(':', '')}Z.dump`
}

async function main() {
  const { config } = await import('dotenv')
  config({ path: '.env.production' })
  const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3')
  const env = process.env
  execFileSync('pg_dump', [env.DATABASE_URI, '-Fc', '--no-owner', '-f', FILE], { stdio: 'inherit' })
  const size = statSync(FILE).size
  if (size === 0) throw new Error('pg_dump wrote an empty file')
  const s3 = new S3Client({
    region: 'auto',
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.BACKUP_R2_ACCESS_KEY_ID || env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.BACKUP_R2_SECRET_ACCESS_KEY || env.R2_SECRET_ACCESS_KEY,
    },
    requestChecksumCalculation: 'WHEN_REQUIRED',
  })
  const key = backupKey(new Date())
  await s3.send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: readFileSync(FILE) }))
  console.log(`${new Date().toISOString()} backup ${key}: ${size} bytes`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
