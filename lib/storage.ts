import "server-only";
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { storagePublicBaseUrl } from "./storage-env";

/**
 * Neon Object Storage (S3-compatible). Two buckets:
 * - tutor-photos: access level public_read, so photos load straight from Neon.
 * - verification-docs: private. Admins open files through short signed links.
 *
 * Uploads always go through Server Actions, which check who the tutor is and
 * the file's type and size first, so no browser ever holds storage keys.
 * Credentials come from AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY,
 * AWS_ENDPOINT_URL_S3 and AWS_REGION (the names `neon deploy` and the Neon
 * Console use).
 */

export { PHOTO_BUCKET, VERIFICATION_BUCKET, photoPublicUrl } from "./storage-env";

const endpoint = process.env.AWS_ENDPOINT_URL_S3 ?? "";

export const isStorageConfigured =
  endpoint !== "" &&
  (process.env.AWS_ACCESS_KEY_ID ?? "") !== "" &&
  (process.env.AWS_SECRET_ACCESS_KEY ?? "") !== "";

let client: S3Client | null = null;

function s3(): S3Client {
  if (!isStorageConfigured) {
    throw new Error("Neon Object Storage is not set up (see README: Neon setup).");
  }
  client ??= new S3Client({
    endpoint,
    region: process.env.AWS_REGION || "us-east-1",
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return client;
}

export async function putFile(
  bucket: string,
  key: string,
  body: Uint8Array,
  contentType: string,
): Promise<void> {
  await s3().send(
    new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }),
  );
}

/** Deletes the given keys. Never throws: a leftover file must not break a save. */
export async function removeFiles(bucket: string, keys: string[]): Promise<void> {
  if (keys.length === 0 || !isStorageConfigured) return;
  try {
    await s3().send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true },
      }),
    );
  } catch (error) {
    console.error("removeFiles", bucket, error);
  }
}

/** Every key under a folder such as "tutors/<id>/". */
export async function listFiles(bucket: string, prefix: string): Promise<string[]> {
  const keys: string[] = [];
  let token: string | undefined;
  do {
    const page = await s3().send(
      new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix, ContinuationToken: token }),
    );
    for (const item of page.Contents ?? []) {
      if (item.Key) keys.push(item.Key);
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
  return keys;
}

/** A link to a private file that works for `seconds` (admins viewing documents). */
export async function signedFileUrl(bucket: string, key: string, seconds = 300): Promise<string> {
  return getSignedUrl(s3(), new GetObjectCommand({ Bucket: bucket, Key: key }), {
    expiresIn: seconds,
  });
}

export function isPhotoStorageReady(): boolean {
  return isStorageConfigured && storagePublicBaseUrl !== "";
}
