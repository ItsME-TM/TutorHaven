import { describe, expect, it } from "vitest";
import {
  formatFeeRange,
  formatList,
  formatPhone,
  initials,
  telHref,
  toInternationalDigits,
  whatsappHref,
} from "./format";

describe("formatList", () => {
  it("joins items in plain English", () => {
    expect(formatList([])).toBe("");
    expect(formatList(["Kandy"])).toBe("Kandy");
    expect(formatList(["Kandy", "Galle"])).toBe("Kandy and Galle");
    expect(formatList(["Kandy", "Galle", "Jaffna"])).toBe("Kandy, Galle and Jaffna");
  });
});

describe("formatFeeRange", () => {
  it("formats a range, a single fee, or nothing", () => {
    expect(formatFeeRange(2500, 3500)).toBe("LKR 2,500 – 3,500");
    expect(formatFeeRange(2000, 2000)).toBe("LKR 2,000");
    expect(formatFeeRange(null, 1500)).toBe("LKR 1,500");
    expect(formatFeeRange(null, null)).toBeNull();
  });
});

describe("phone helpers", () => {
  it("converts local and international numbers to digits with 94", () => {
    expect(toInternationalDigits("0771234567")).toBe("94771234567");
    expect(toInternationalDigits("+94 77 123 4567")).toBe("94771234567");
    expect(toInternationalDigits("771234567")).toBe("94771234567");
  });

  it("builds display text and links", () => {
    expect(formatPhone("0771234567")).toBe("077 123 4567");
    expect(telHref("0771234567")).toBe("tel:+94771234567");
    expect(whatsappHref("0771234567", "Hi there")).toBe(
      "https://wa.me/94771234567?text=Hi%20there",
    );
  });
});

describe("initials", () => {
  it("uses first and last name", () => {
    expect(initials("Nimal Perera")).toBe("NP");
    expect(initials("Ayesha de Silva Fernando")).toBe("AF");
    expect(initials("Kasun")).toBe("K");
  });
});
