import { S3Client, PutObjectCommand, GetObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';

export const NEON_UPLOADS_BUCKET = 'uploads';

export function isNeonObjectStorageConfigured(): boolean {
  return Boolean(
    process.env.AWS_ENDPOINT_URL_S3 &&
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY
  );
}

export function getNeonS3Client(): S3Client {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  const region = process.env.AWS_REGION ?? 'ap-southeast-1';
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error('Neon Object Storage credentials are not configured.');
  }

  return new S3Client({
    region,
    endpoint,
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
  });
}

export async function putNeonObject(
  key: string,
  body: Buffer | Uint8Array,
  contentType: string
): Promise<void> {
  const s3 = getNeonS3Client();
  await s3.send(
    new PutObjectCommand({
      Bucket: NEON_UPLOADS_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    })
  );
}

export async function getNeonObject(
  key: string
): Promise<{ data: Uint8Array; contentType: string } | null> {
  const s3 = getNeonS3Client();
  try {
    const res = await s3.send(
      new GetObjectCommand({
        Bucket: NEON_UPLOADS_BUCKET,
        Key: key,
      })
    );
    if (!res.Body) return null;
    const data = await res.Body.transformToByteArray();
    return {
      data,
      contentType: res.ContentType ?? 'application/octet-stream',
    };
  } catch (err: unknown) {
    const code = (err as { name?: string; $metadata?: { httpStatusCode?: number } })?.name;
    const status = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
    if (code === 'NoSuchKey' || status === 404) return null;
    throw err;
  }
}

export async function listNeonObjects(prefix = ''): Promise<string[]> {
  const s3 = getNeonS3Client();
  const res = await s3.send(
    new ListObjectsV2Command({
      Bucket: NEON_UPLOADS_BUCKET,
      Prefix: prefix,
      MaxKeys: 20,
    })
  );
  return (res.Contents ?? []).map((o) => o.Key ?? '').filter(Boolean);
}

export async function callNeonHelloFunction(): Promise<{
  ok: boolean;
  status: number;
  body: string;
}> {
  const branchId = process.env.NEON_BRANCH_ID;
  const suffix = process.env.NEON_FUNCTION_HOST_SUFFIX;
  if (!branchId || !suffix) {
    throw new Error('NEON_BRANCH_ID and NEON_FUNCTION_HOST_SUFFIX are not set.');
  }
  const url = `https://${branchId}-hello.${suffix}/`;
  const res = await fetch(url, { cache: 'no-store' });
  const body = await res.text();
  return { ok: res.ok, status: res.status, body: body.slice(0, 200) };
}

export async function probeNeonAiGateway(): Promise<{
  ok: boolean;
  status: number;
  detail: string;
}> {
  const baseUrl = process.env.NEON_AI_GATEWAY_BASE_URL;
  const token = process.env.NEON_AI_GATEWAY_TOKEN;
  if (!baseUrl || !token) {
    throw new Error('NEON_AI_GATEWAY_BASE_URL and NEON_AI_GATEWAY_TOKEN are not set.');
  }
  const res = await fetch(`${baseUrl.replace(/\/$/, '')}/models`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  const text = await res.text();
  return { ok: res.ok, status: res.status, detail: text.slice(0, 200) };
}
