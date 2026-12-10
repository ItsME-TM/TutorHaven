import "server-only";
import { photoPublicUrl } from "@/lib/supabase/env";
import { publicClient } from "@/lib/supabase/public";
import type { Taxonomy } from "./source";
import type { ClassType, Medium, PublicReview, TutorFaq, TutorRecord } from "./types";

/**
 * SUPABASE DATA SOURCE. Same shapes as the local source (source.ts), read with
 * the anon key so RLS only returns live tutors. Private location fields come
 * from the public_tutor_locations view, which already hides them unless the
 * tutor opted in.
 */

type TaxonomyRow = {
  id: number;
  slug: string;
  name_en: string;
  name_si: string;
  name_ta: string;
};

export type TutorRow = {
  id: string;
  slug: string;
  display_name: string;
  headline: string;
  bio: string;
  photo_path: string | null;
  years_experience: number | null;
  qualifications: string;
  mediums: string[];
  class_types: string[];
  fee_min_lkr: number | null;
  fee_max_lkr: number | null;
  timetable: string;
  phone_public: string;
  whatsapp: string | null;
  facebook_url: string | null;
  youtube_url: string | null;
  status: TutorRecord["status"];
  plan_code: TutorRecord["planCode"];
  completeness: number;
  published_at: string | null;
  updated_at: string;
  verified_at: string | null;
  /** jsonb array of { question, answer } (checked by a constraint). */
  faqs: unknown;
};

export type TutorSubjectRow = { tutor_id: string; subject_id: number; level_id: number };

export type TutorLocationRow = {
  tutor_id: string;
  town_id: number;
  venue_name: string | null;
  address_line: string | null;
  is_home_visit: boolean;
  venue_lat: number | null;
  venue_lng: number | null;
  show_exact_location: boolean;
  sort: number;
};

export type PublicReviewRow = {
  id: string;
  tutor_id: string;
  reviewer_name: string;
  reviewer_relation: PublicReview["reviewerRelation"];
  rating: number;
  body: string;
  created_at: string;
};

export const TUTOR_COLUMNS =
  "id, slug, display_name, headline, bio, photo_path, years_experience, qualifications, mediums, class_types, fee_min_lkr, fee_max_lkr, timetable, phone_public, whatsapp, facebook_url, youtube_url, status, plan_code, completeness, published_at, updated_at, verified_at, faqs";

function names(row: TaxonomyRow) {
  return {
    id: row.id,
    slug: row.slug,
    nameEn: row.name_en,
    nameSi: row.name_si,
    nameTa: row.name_ta,
  };
}

function orThrow<T>(
  result: { data: T | null; error: { message: string } | null },
  what: string,
): T {
  if (result.error || result.data === null) {
    throw new Error(`Supabase: could not load ${what}: ${result.error?.message ?? "no data"}`);
  }
  return result.data;
}

export async function fetchTaxonomy(): Promise<Taxonomy> {
  const db = publicClient();
  const [districts, towns, subjects, levels] = await Promise.all([
    db.from("districts").select("*").order("id"),
    db.from("towns").select("*").order("id"),
    db.from("subjects").select("*").order("id"),
    db.from("levels").select("*").order("sort"),
  ]);

  return {
    districts: orThrow(districts, "districts").map((row) => ({
      ...names(row),
      province: row.province,
      lat: row.lat,
      lng: row.lng,
    })),
    towns: orThrow(towns, "towns").map((row) => ({
      ...names(row),
      districtId: row.district_id,
      lat: row.lat,
      lng: row.lng,
    })),
    subjects: orThrow(subjects, "subjects").map((row) => ({
      ...names(row),
      category: row.category,
    })),
    levels: orThrow(levels, "levels").map((row) => ({ ...names(row), sort: row.sort })),
  };
}

/** Keeps only well-formed { question, answer } entries from the jsonb column. */
export function parseTutorFaqs(value: unknown): TutorFaq[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((entry) => {
    if (
      typeof entry === "object" &&
      entry !== null &&
      typeof entry.question === "string" &&
      typeof entry.answer === "string" &&
      entry.question.trim() !== "" &&
      entry.answer.trim() !== ""
    ) {
      return [{ question: entry.question.trim(), answer: entry.answer.trim() }];
    }
    return [];
  });
}

/** Pure mapping from database rows to a TutorRecord (unit tested). */
export function tutorRecordFromRows(
  row: TutorRow,
  subjects: TutorSubjectRow[],
  locations: TutorLocationRow[],
  reviews: PublicReviewRow[] = [],
): TutorRecord {
  return {
    id: row.id,
    slug: row.slug,
    displayName: row.display_name,
    headline: row.headline,
    bio: row.bio,
    photoUrl: photoPublicUrl(row.photo_path),
    yearsExperience: row.years_experience,
    qualifications: row.qualifications,
    mediums: row.mediums as Medium[],
    classTypes: row.class_types as ClassType[],
    feeMinLkr: row.fee_min_lkr,
    feeMaxLkr: row.fee_max_lkr,
    timetable: row.timetable,
    phonePublic: row.phone_public,
    whatsapp: row.whatsapp,
    facebookUrl: row.facebook_url,
    youtubeUrl: row.youtube_url,
    status: row.status,
    planCode: row.plan_code,
    completeness: row.completeness,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
    verifiedAt: row.verified_at,
    faqs: parseTutorFaqs(row.faqs),
    reviews: reviews
      .filter((item) => item.tutor_id === row.id)
      .sort((first, second) => second.created_at.localeCompare(first.created_at))
      .map((item) => ({
        id: item.id,
        reviewerName: item.reviewer_name,
        reviewerRelation: item.reviewer_relation,
        rating: item.rating,
        body: item.body,
        createdAt: item.created_at,
      })),
    subjects: subjects
      .filter((item) => item.tutor_id === row.id)
      .map((item) => ({ subjectId: item.subject_id, levelId: item.level_id })),
    locations: locations
      .filter((item) => item.tutor_id === row.id)
      .sort((first, second) => first.sort - second.sort)
      .map((item) => ({
        townId: item.town_id,
        venueName: item.venue_name,
        addressLine: item.show_exact_location ? item.address_line : null,
        isHomeVisit: item.is_home_visit,
        showExactLocation: item.show_exact_location,
        venueLat: item.show_exact_location ? item.venue_lat : null,
        venueLng: item.show_exact_location ? item.venue_lng : null,
      })),
  };
}

const PAGE_SIZE = 1000;

async function fetchAll<T>(
  query: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  what: string,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const page = orThrow(await query(from, from + PAGE_SIZE - 1), what);
    rows.push(...page);
    if (page.length < PAGE_SIZE) {
      return rows;
    }
  }
}

/** Every live tutor with subjects and public locations. */
export async function fetchLiveTutorRecords(): Promise<TutorRecord[]> {
  const db = publicClient();
  const [tutors, subjects, locations, reviews] = await Promise.all([
    fetchAll<TutorRow>(
      (from, to) =>
        db.from("tutors").select(TUTOR_COLUMNS).eq("status", "live").order("id").range(from, to),
      "tutors",
    ),
    fetchAll<TutorSubjectRow>(
      (from, to) =>
        db
          .from("tutor_subjects")
          .select("tutor_id, subject_id, level_id")
          .order("tutor_id")
          .range(from, to),
      "tutor subjects",
    ),
    fetchAll<TutorLocationRow>(
      (from, to) => db.from("public_tutor_locations").select("*").order("id").range(from, to),
      "tutor locations",
    ),
    fetchAll<PublicReviewRow>(
      (from, to) => db.from("public_reviews").select("*").order("id").range(from, to),
      "reviews",
    ),
  ]);

  return tutors.map((row) => tutorRecordFromRows(row, subjects, locations, reviews));
}
