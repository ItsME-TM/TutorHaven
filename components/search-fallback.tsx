import Link from "next/link";
import { TutorList } from "@/components/tutor-list";
import { listLiveTutors, listOnlineTutors, listTutorsNearTown } from "@/lib/data";
import type { Tutor } from "@/lib/data/types";
import { SUBJECTS_PATH, TOWNS_PATH } from "@/lib/routes";
import type { LandingMatch } from "@/lib/search-suggestions";
import { CHIP } from "@/lib/ui-classes";

const FALLBACK_COUNT = 6;
const FALLBACK_RADIUS_KM = 40;

type Fallback = { heading: string; tutors: Tutor[] };

/** The closest useful tutors for a search that found nobody, or null when nothing fits. */
async function closestTutors({ subject, town }: LandingMatch): Promise<Fallback | null> {
  const subjectId = subject?.id;
  const what = subject ? `${subject.nameEn} tutors` : "Tutors";

  if (town) {
    const inTown = await listLiveTutors({ subjectId, townId: town.id });
    if (inTown.length > 0) {
      return { heading: `${what} in ${town.nameEn}`, tutors: inTown };
    }
    const nearby = await listTutorsNearTown(town.slug, {
      subjectId,
      radiusKm: FALLBACK_RADIUS_KM,
      limit: FALLBACK_COUNT,
    });
    if (nearby.length > 0) {
      return { heading: `${what} near ${town.nameEn}`, tutors: nearby.map((item) => item.tutor) };
    }
    const online = await listOnlineTutors(subjectId);
    if (online.length > 0) {
      return { heading: `${what} who teach online`, tutors: online };
    }
  }
  if (subject) {
    const tutors = await listLiveTutors({ subjectId });
    if (tutors.length > 0) {
      return { heading: `All ${what}`, tutors };
    }
  }
  return null;
}

/** Shown instead of an empty results list, so a parent always has a next step. */
export async function SearchFallback({ match }: { match: LandingMatch }) {
  const fallback = await closestTutors(match);
  if (!fallback) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-muted-foreground">
          No tutors match yet. Try just a subject or a town, or browse:
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href={SUBJECTS_PATH} className={CHIP}>
            All subjects
          </Link>
          <Link href={TOWNS_PATH} className={CHIP}>
            All towns
          </Link>
        </div>
      </div>
    );
  }
  return (
    <section className="flex flex-col gap-3">
      <p className="text-muted-foreground">No exact match yet. These tutors are the closest.</p>
      <h2 className="text-xl font-semibold">{fallback.heading}</h2>
      <TutorList tutors={fallback.tutors.slice(0, FALLBACK_COUNT)} />
    </section>
  );
}
