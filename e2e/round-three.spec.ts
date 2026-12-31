import { expect, test } from "@playwright/test";

// Round three: SEO landing pages, guides, fees, tutor FAQ and crawl files. Demo mode data.

test("exam hub links to an exam page, which links to its town page", async ({ page }) => {
  await page.goto("/exams");
  await page.getByRole("link", { name: /^A\/L/ }).first().click();
  await expect(page).toHaveURL(/\/exams\/al$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "A/L Tuition Classes in Sri Lanka",
  );
  await page
    .getByRole("link", { name: /^Kandy/ })
    .first()
    .click();
  await expect(page).toHaveURL(/\/exams\/al\/kandy$/);
  // Next keeps the previous page mounted but hidden after a client navigation.
  await expect(page.getByText(/^Typical fee:/).filter({ visible: true })).toBeVisible();
});

test("exam and medium pages 404 when unknown", async ({ request }) => {
  expect((await request.get("/exams/not-an-exam")).status()).toBe(404);
  expect((await request.get("/medium/klingon")).status()).toBe(404);
  expect((await request.get("/medium/english/not-a-subject-tuition")).status()).toBe(404);
});

test("medium page lists tutors and subject pages", async ({ page }) => {
  await page.goto("/medium/english");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "English Medium Tuition Classes",
  );
  await expect(page.getByRole("heading", { name: "English medium subjects" })).toBeVisible();
});

test("filtered listing URLs are marked noindex", async ({ request }) => {
  const clean = await request.get("/exams/al");
  expect(clean.headers()["x-robots-tag"]).toBeUndefined();
  const filtered = await request.get("/exams/al?medium=en");
  expect(filtered.headers()["x-robots-tag"]).toBe("noindex, follow");
});

test("profile has ProfilePage JSON-LD and the tutor's own FAQ", async ({ page }) => {
  await page.goto("/tutor/nimal-perera-combined-maths-kandy");
  await expect(page.getByText("Can my child join in the middle of the year?")).toBeVisible();
  const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(jsonLd.join("")).toContain('"@type":"ProfilePage"');
});

test("guides, fees and crawl files are served", async ({ page, request }) => {
  await page.goto("/guides");
  await page.getByRole("link", { name: /A\/L Streams Explained/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("A/L Streams Explained");
  const jsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(jsonLd.join("")).toContain('"@type":"Article"');

  await page.goto("/tuition-fees");
  await expect(page.getByRole("heading", { name: "Fees by subject" })).toBeVisible();

  expect(await (await request.get("/llms.txt")).text()).toContain("## Guides");
  expect((await request.get("/manifest.webmanifest")).status()).toBe(200);
  // No INDEXNOW_KEY in tests: the key file is not served.
  expect((await request.get("/indexnow-key.txt")).status()).toBe(404);
});

test("FAQ editor and search demand report never crash without a session", async ({ page }) => {
  for (const path of ["/dashboard/profile/about", "/admin/search-demand"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBeLessThan(500);
  }
});
