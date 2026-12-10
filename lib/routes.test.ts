import { describe, expect, it } from "vitest";
import {
  absoluteUrl,
  examTownPath,
  guidePath,
  mediumSubjectPath,
  subjectPath,
  subjectSlugFromParam,
  subjectTownPath,
  townPath,
  tutorPath,
} from "./routes";

describe("routes", () => {
  it("builds public paths", () => {
    expect(tutorPath("nimal-perera")).toBe("/tutor/nimal-perera");
    expect(subjectPath("maths")).toBe("/maths-tuition");
    expect(subjectTownPath("maths", "kandy")).toBe("/maths-tuition/kandy");
    expect(townPath("kandy")).toBe("/tuition-in/kandy");
    expect(examTownPath("al", "kandy")).toBe("/exams/al/kandy");
    expect(mediumSubjectPath("english", "maths")).toBe("/medium/english/maths-tuition");
    expect(guidePath("choose-a-tutor")).toBe("/guides/choose-a-tutor");
  });

  it("reads the subject slug back from a URL segment", () => {
    expect(subjectSlugFromParam("combined-maths-tuition")).toBe("combined-maths");
    expect(subjectSlugFromParam("maths")).toBeNull();
    expect(subjectSlugFromParam("-tuition")).toBeNull();
  });

  it("makes absolute URLs from the site URL", () => {
    expect(absoluteUrl("/")).toBe("https://example.test");
    expect(absoluteUrl("/tutor/a")).toBe("https://example.test/tutor/a");
  });
});
