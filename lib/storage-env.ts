/**
 * Bucket names and public photo links. Kept apart from lib/storage.ts (which
 * loads the S3 client) so pages can build photo URLs cheaply.
 */
export const PHOTO_BUCKET = "tutor-photos";

/** Private bucket for qualification documents (verified badge). */
export const VERIFICATION_BUCKET = "verification-docs";

/**
 * Where public_read objects are served from: the branch's storage endpoint,
 * e.g. https://<branch-id>.storage.c-2.ap-southeast-1.aws.neon.tech
 * STORAGE_PUBLIC_URL overrides it (for a CDN in front, for example).
 */
export const storagePublicBaseUrl = (
  process.env.STORAGE_PUBLIC_URL ||
  process.env.AWS_ENDPOINT_URL_S3 ||
  ""
).replace(/\/+$/, "");

/** Public URL of a file in the tutor-photos bucket. */
export function photoPublicUrl(photoPath: string | null): string | null {
  if (!photoPath || !storagePublicBaseUrl) {
    return null;
  }
  return `${storagePublicBaseUrl}/${PHOTO_BUCKET}/${photoPath}`;
}
