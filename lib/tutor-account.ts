import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { updateTag } from "next/cache";
import { after } from "next/server";
import { pingIndexNow } from "@/lib/indexnow";
import { tutorPath } from "@/lib/routes";
import { completeness, missingForReview, type CompletenessInput } from "@/lib/completeness";
import {
  TUTOR_COLUMNS,
  type TutorLocationRow,
  type TutorRow,
  type TutorSubjectRow,
} from "@/lib/data/supabase-source";

/** The signed-in tutor's own profile, including private fields and drafts. */
export type OwnTutor = {
  row: TutorRow & { reject_reason: string | null; needs_recheck: boolean };
  subjects: TutorSubjectRow[];
  locations: (TutorLocationRow & { id: string })[];
};

export async function getOwnTutor(
  supabase: SupabaseClient,
  userId: string,
): Promise<OwnTutor | null> {
  const { data: row, error } = await supabase
    .from("tutors")
    .select(`${TUTOR_COLUMNS}, reject_reason, needs_recheck`)
    .eq("user_id", userId)
    .maybeSingle<OwnTutor["row"]>();
  if (error) {
    throw new Error(`Could not load your profile: ${error.message}`);
  }
  if (!row) {
    return null;
  }
  const [subjects, locations] = await Promise.all([
    supabase.from("tutor_subjects").select("tutor_id, subject_id, level_id").eq("tutor_id", row.id),
    supabase.from("tutor_locations").select("*").eq("tutor_id", row.id).order("sort"),
  ]);
  return {
    row,
    subjects: (subjects.data ?? []) as TutorSubjectRow[],
    locations: (locations.data ?? []) as OwnTutor["locations"],
  };
}

export function completenessInput(tutor: OwnTutor): CompletenessInput {
  return {
    displayName: tutor.row.display_name,
    headline: tutor.row.headline,
    bio: tutor.row.bio,
    hasPhoto: tutor.row.photo_path !== null,
    subjectCount: tutor.subjects.length,
    locationCount: tutor.locations.length,
    teachesOnline: tutor.row.class_types.includes("online"),
    phonePublic: tutor.row.phone_public,
    mediumCount: tutor.row.mediums.length,
    qualifications: tutor.row.qualifications,
    feeMinLkr: tutor.row.fee_min_lkr,
    timetable: tutor.row.timetable,
  };
}

export function tutorProgress(tutor: OwnTutor) {
  const input = completenessInput(tutor);
  return { ...completeness(input), missing: missingForReview(input) };
}

/**
 * Public pages that show this tutor refresh on their next visit, and Bing /
 * Yandex are told the profile changed (IndexNow, after the response is sent).
 */
export function refreshPublicPages(slug: string) {
  updateTag("tutors");
  updateTag(`tutor:${slug}`);
  after(() => pingIndexNow([tutorPath(slug)]));
}
