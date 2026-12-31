import { expect, test } from "@playwright/test";

test("filters on a landing page narrow the list and can be cleared", async ({ page }) => {
  await page.goto("/combined-maths-tuition");
  await page.getByText("Filter and sort").click();
  const filterForm = page.getByRole("form", { name: "Filter tutors" });
  await filterForm.getByLabel("Medium").selectOption("ta");
  await filterForm.getByRole("button", { name: "Apply" }).click();

  await expect(page).toHaveURL(/medium=ta/);
  await expect(page.getByText(/Showing 1 of 4 tutors/)).toBeVisible();
  // Filtered URLs still point Google at the clean page.
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    /\/combined-maths-tuition$/,
  );

  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/combined-maths-tuition$/);
});

test("level page is indexable with 3+ tutors and 404s when empty", async ({ page }) => {
  const response = await page.goto("/combined-maths-tuition/kandy/al");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "A/L Combined Mathematics Tuition in Kandy",
  );
  await expect(page.locator("meta[name=robots]")).toHaveCount(0);

  const missing = await page.goto("/combined-maths-tuition/kandy/university");
  expect(missing?.status()).toBe(404);
});

test("online page lists online subjects", async ({ page }) => {
  await page.goto("/online");
  await page
    .getByRole("main")
    .getByRole("link", { name: /^Physics/ })
    .click();
  await expect(page).toHaveURL(/\/online\/physics-tuition$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Online Physics Classes");
});

test("map page draws the map and filters the list", async ({ page }) => {
  await page.goto("/map");
  await expect(page.locator(".maplibregl-canvas")).toBeVisible({ timeout: 15_000 });

  await page.getByLabel("Subject").selectOption({ label: "Japanese" });
  await expect(page.getByText(/^1 class · closest first$/)).toBeVisible();
});

test("robots.txt and sitemap.xml are served", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain("Disallow: /dashboard");

  const index = await (await request.get("/sitemap.xml")).text();
  expect(index).toContain("<sitemapindex");
  const tutors = await (await request.get("/sitemaps/sitemap/tutors.xml")).text();
  expect(tutors).toContain("/tutor/");
  expect(tutors).not.toContain("pending-review-sample");
  const landing = await (await request.get("/sitemaps/sitemap/landing.xml")).text();
  expect(landing).toContain("/combined-maths-tuition/kandy/al");
});

test("hub pages, share kit and QR code are served; pending tutors stay hidden", async ({
  request,
}) => {
  for (const path of ["/subjects", "/towns"]) {
    expect((await request.get(path)).status()).toBe(200);
  }

  const share = await request.get("/tutor/shehan-dissanayake-combined-maths-kandy/share");
  expect(share.status()).toBe(200);
  expect(await share.text()).toContain("noindex");

  const qr = await request.get("/tutor/shehan-dissanayake-combined-maths-kandy/qr");
  expect(qr.headers()["content-type"]).toContain("image/svg+xml");

  expect((await request.get("/tutor/pending-review-sample/share")).status()).toBe(404);
  expect((await request.get("/tutor/pending-review-sample/qr")).status()).toBe(404);
});

test("search suggests the matching landing pages", async ({ request }) => {
  const response = await request.get("/search?q=A%2FL+combined+maths+kandy");
  const html = await response.text();
  expect(html).toContain('href="/combined-maths-tuition/kandy/al"');
  expect(html).toContain('href="/combined-maths-tuition/kandy"');
});
