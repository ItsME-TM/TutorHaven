import { expect, test } from "@playwright/test";

// Demo mode (no database): sample tutor 1 is verified and has two approved reviews.
const PROFILE = "/tutor/nimal-perera-combined-maths-kandy";

test("profile shows the verified badge, rating, reviews and review JSON-LD", async ({ page }) => {
  await page.goto(PROFILE);
  await expect(page.getByText("Verified", { exact: true }).first()).toBeVisible();
  await expect(page.getByLabel("Rated 4.5 out of 5 from 2 reviews").first()).toBeVisible();
  const reviews = page.locator("#reviews");
  await expect(reviews.getByRole("heading", { name: "Reviews" })).toBeVisible();
  await expect(reviews.getByText("Sanjeewa K.")).toBeVisible();

  const jsonLd = (await page.locator('script[type="application/ld+json"]').allTextContents()).join(
    "\n",
  );
  expect(jsonLd).toContain('"AggregateRating"');
  expect(jsonLd).toContain('"reviewCount":2');
});

test("listing cards show the badge and the rating", async ({ page }) => {
  await page.goto("/combined-maths-tuition/kandy");
  const card = page.locator("article", { hasText: "Nimal Perera" });
  await expect(card.getByText("Verified")).toBeVisible();
  await expect(card.getByLabel(/Rated 4\.5 out of 5/)).toBeVisible();
});

test("a parent can send a message without client JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(PROFILE);
  await page.getByRole("link", { name: "Send a message" }).click();
  await expect(page).toHaveURL(/\/message$/);
  await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/);

  const form = page.getByRole("form", { name: "Message the tutor" });
  await form.getByLabel("Your name").fill("Kamala");
  await form.getByLabel("Phone or WhatsApp").fill("077 123 4567");
  await form.getByLabel("Message").fill("Is there space in the Saturday class?");
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Message sent");
  await expect(page.getByRole("link", { name: /on WhatsApp$/ })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/94\d+\?text=/,
  );
  await context.close();
});

test("links in a message are refused with a clear error", async ({ page }) => {
  await page.goto(`${PROFILE}/message`);
  const form = page.getByRole("form", { name: "Message the tutor" });
  await form.getByLabel("Your name").fill("Spammer");
  await form.getByLabel("Phone or WhatsApp").fill("0771234567");
  await form.getByLabel("Message").fill("Cheap notes at www.spam-notes.lk today");
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(page).toHaveURL(/invalid=message/);
  await expect(page.getByRole("alert").filter({ hasText: "without links" })).toBeVisible();
});

test("a parent can write a review", async ({ page }) => {
  await page.goto(PROFILE);
  await page.getByRole("link", { name: "Write a review" }).click();
  const form = page.getByRole("form", { name: "Write a review" });
  await form.getByLabel(/Excellent/).check();
  await form.getByLabel("Parent").check();
  await form.getByLabel("Your name").fill("Sunil");
  await form.getByLabel("Your review").fill("My son enjoys the classes and his marks went up.");
  await form.getByLabel("Your phone or email").fill("0771234567");
  await form.getByLabel(/this review is honest/).check();
  await form.getByRole("button", { name: "Send review" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thanks for your review");
});

test("message and review forms 404 for tutors that are not live", async ({ request }) => {
  for (const path of ["message", "review"]) {
    expect((await request.get(`/tutor/pending-review-sample/${path}`)).status()).toBe(404);
  }
});

test("new dashboard and admin pages never crash without a session", async ({ page }) => {
  for (const path of [
    "/dashboard/enquiries",
    "/dashboard/verification",
    "/admin/reviews",
    "/admin/verification",
    "/admin/messages",
  ]) {
    const response = await page.goto(path);
    expect(response?.status()).toBeLessThan(500);
  }
});
