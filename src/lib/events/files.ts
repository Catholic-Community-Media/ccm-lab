import 'server-only'
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3'

let client: S3Client | null = null
const s3 = () => (client ??= new S3Client({ region: 'auto', endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`, forcePathStyle: true,
  credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID || '', secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '' } }))

/** Bytes of a submitted file (same bucket and prefix the storage plugin writes to). */
export async function readEventFile(doc: { filename: string; prefix?: string | null }): Promise<Buffer> {
  const key = `${doc.prefix || 'event-files'}/${doc.filename}`
  const res = await s3().send(new GetObjectCommand({ Bucket: process.env.R2_BUCKET || '', Key: key }))
  return Buffer.from(await res.Body!.transformToByteArray())
}
