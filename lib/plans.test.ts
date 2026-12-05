import { describe, expect, it } from "vitest";
import { FEATURES, PLAN_CODES, canUse } from "./plans";

describe("canUse", () => {
  it("allows every feature on every plan while the site is free", () => {
    for (const planCode of PLAN_CODES) {
      for (const feature of FEATURES) {
        expect(canUse({ plan_code: planCode }, feature)).toBe(true);
      }
    }
  });
});
