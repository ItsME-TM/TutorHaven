/**
 * Supabase settings. When the URL and anon key are missing, the app falls back
 * to the local sample data (lib/data/sample-tutors.ts) and the sign-in,
 * dashboard and admin areas show a "not connected" notice instead.
 *
 * Supabase now calls the anon key the "publishable" key and the service-role
 * key the "secret" key; either name works.
 */
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "";

export const isSupabaseConfigured = supabaseUrl !== "" && supabaseAnonKey !== "";

export const PHOTO_BUCKET = "tutor-photos";

/** Private bucket for qualification documents (verified badge). Admins read it with signed URLs. */
export const VERIFICATION_BUCKET = "verification-docs";

/** Public URL of a file in the tutor-photos bucket. */
export function photoPublicUrl(photoPath: string | null): string | null {
  if (!photoPath || !isSupabaseConfigured) {
    return null;
  }
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${PHOTO_BUCKET}/${photoPath}`;
}
