import type { TutorRecord } from "@/lib/data/types";
import { canUse } from "@/lib/plans";

/** True when the tutor was verified by an admin and their plan includes the badge. */
export function showVerifiedBadge(tutor: Pick<TutorRecord, "verifiedAt" | "planCode">): boolean {
  return tutor.verifiedAt !== null && canUse({ plan_code: tutor.planCode }, "verified_badge");
}
