import { expect, test } from "@playwright/test";

const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "TutorHaven";

test("home page shows the brand and search, and search finds a tutor", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(new RegExp(SITE_NAME));
  await expect(page.getByRole("link", { name: SITE_NAME, exact: true })).toBeVisible();

  await page.getByRole("searchbox", { name: "Subject, town or tutor name" }).fill("physics jaffna");
  await page.getByRole("button", { name: "Search" }).click();

  await expect(page).toHaveURL(/\/search\?q=physics\+jaffna/);
  await expect(page.getByText(/1 result/)).toBeVisible();
});

test("an empty landing page returns 404", async ({ page }) => {
  const response = await page.goto("/history-tuition");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});
