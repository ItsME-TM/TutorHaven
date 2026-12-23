import { describe, expect, it } from "vitest";
import { enquiryEmail, forwardRequestEmail } from "./email";

const input = {
  tutorName: "Ranith Fernando",
  parentName: "Nimal",
  contactPhone: "0771234567",
  contactEmail: "",
  studentLevel: "A/L 2027",
  message: "Do you have a Saturday group class?",
};

describe("enquiry emails", () => {
  it("tells the tutor about a new message", () => {
    const email = enquiryEmail(input);
    expect(email.subject).toBe("New class enquiry from Nimal");
    expect(email.text).toContain("Do you have a Saturday group class?");
    expect(email.text).toContain("Reply to: 0771234567");
  });

  it("asks the admin to forward a message the tutor can't see", () => {
    const email = forwardRequestEmail(input);
    expect(email.subject).toBe("Forward to Ranith Fernando: message from Nimal");
    expect(email.text).toContain("has no account email");
    expect(email.text).toContain("Do you have a Saturday group class?");
    expect(email.text).toContain("Grade / exam: A/L 2027");
    expect(email.text).toContain("https://example.test/admin/messages");
  });
});
