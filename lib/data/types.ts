// Shapes used by pages. They mirror the database tables in docs/PLAN.md, so the
// demo source and the database source (lib/data/db-source.ts) return the same types.

export const MEDIUMS = ["si", "ta", "en"] as const;
export type Medium = (typeof MEDIUMS)[number];

export const CLASS_TYPES = ["individual", "group", "mass", "online", "home_visit"] as const;
export type ClassType = (typeof CLASS_TYPES)[number];

export const TUTOR_STATUSES = ["draft", "pending", "live", "rejected", "suspended"] as const;
export type TutorStatus = (typeof TUTOR_STATUSES)[number];

export type District = {
  id: number;
  slug: string;
  nameEn: string;
  nameSi: string;
  nameTa: string;
  province: string;
  /** Approximate centre, used to place the district on the map. */
  lat: number;
  lng: number;
};

export type Town = {
  id: number;
  districtId: number;
  slug: string;
  nameEn: string;
  nameSi: string;
  nameTa: string;
  lat: number;
  lng: number;
};

export type Subject = {
  id: number;
  slug: string;
  nameEn: string;
  nameSi: string;
  nameTa: string;
  category: string;
};

export type Level = {
  id: number;
  slug: string;
  nameEn: string;
  nameSi: string;
  nameTa: string;
  sort: number;
};

export const REVIEWER_RELATIONS = ["student", "parent"] as const;
export type ReviewerRelation = (typeof REVIEWER_RELATIONS)[number];

/** An approved review as visitors see it (no reviewer contact, see public_reviews). */
export type PublicReview = {
  id: string;
  reviewerName: string;
  reviewerRelation: ReviewerRelation;
  rating: number;
  body: string;
  createdAt: string;
};

/** A question and answer the tutor wrote for their own profile (max 6). */
export type TutorFaq = { question: string; answer: string };

/** A tutor row as stored (ids only), like `tutors` + `tutor_subjects` + `tutor_locations`. */
export type TutorRecord = {
  id: string;
  slug: string;
  displayName: string;
  headline: string;
  bio: string;
  photoUrl: string | null;
  yearsExperience: number | null;
  qualifications: string;
  mediums: Medium[];
  classTypes: ClassType[];
  feeMinLkr: number | null;
  feeMaxLkr: number | null;
  timetable: string;
  phonePublic: string;
  whatsapp: string | null;
  facebookUrl: string | null;
  youtubeUrl: string | null;
  status: TutorStatus;
  planCode: "free" | "basic" | "pro";
  completeness: number;
  publishedAt: string | null;
  updatedAt: string;
  /** Set by an admin after checking a qualification document; shows the Verified badge. */
  verifiedAt: string | null;
  /** Approved reviews only, newest first. */
  reviews: PublicReview[];
  /** Tutor-written FAQ, shown on the profile and in FAQPage JSON-LD. */
  faqs: TutorFaq[];
  subjects: { subjectId: number; levelId: number }[];
  locations: {
    townId: number;
    venueName: string | null;
    // Never rendered unless showExactLocation is true (see CLAUDE.md).
    addressLine: string | null;
    isHomeVisit: boolean;
    showExactLocation: boolean;
    /** Class venue coordinates; only used on the map when showExactLocation is true. */
    venueLat: number | null;
    venueLng: number | null;
  }[];
};

export type TutorSubject = { subject: Subject; level: Level };

export type TutorLocation = {
  town: Town;
  district: District;
  venueName: string | null;
  /** Already null when the tutor has not chosen to show their exact venue. */
  addressLine: string | null;
  isHomeVisit: boolean;
  /** Null unless the tutor opted in to show the exact venue. */
  venue: { lat: number; lng: number } | null;
};

/** A live tutor with taxonomy resolved, ready for rendering. */
export type Tutor = Omit<TutorRecord, "subjects" | "locations" | "status"> & {
  subjects: TutorSubject[];
  locations: TutorLocation[];
};

export type TutorFilter = {
  subjectId?: number;
  levelId?: number;
  townId?: number;
  districtId?: number;
};

export type CountBySlug = { slug: string; count: number };

/** One map pin per tutor location. Never a home address (see lib/data/map-points.ts). */
export type MapPoint = {
  id: string;
  tutorSlug: string;
  name: string;
  headline: string;
  townName: string;
  subjectSlugs: string[];
  subjectNames: string[];
  levelSlugs: string[];
  mediums: Medium[];
  online: boolean;
  lat: number;
  lng: number;
};
