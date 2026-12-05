/**
 * Feature gating for future paid plans. Everything is free during launch,
 * so canUse() always returns true. When paid plans arrive, only this file
 * changes; every feature check in the app already goes through it.
 */
export const PLAN_CODES = ["free", "basic", "pro"] as const;
export type PlanCode = (typeof PLAN_CODES)[number];

export const FEATURES = [
  "profile",
  "map_pin",
  "share_kit",
  "stats",
  "featured_placement",
  "verified_badge",
] as const;
export type Feature = (typeof FEATURES)[number];

export type PlanHolder = {
  plan_code: PlanCode;
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- arguments are used once paid plans exist
export function canUse(tutor: PlanHolder, feature: Feature): boolean {
  return true;
}
