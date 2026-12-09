import { expect, test } from "@playwright/test";

// CI runs without Supabase (demo mode), so these check the pages degrade
// cleanly. The full sign-in flow needs a Supabase project (see README).

test("join page links tutors to sign-up or email", async ({ page }) => {
  await page.goto("/join");
  const cta = page.getByRole("link", { name: /Create your free profile|Register your interest/ });
  await expect(cta.first()).toBeVisible();
});

test("login page is not indexed", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Sign in");
  await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/);
});

test("dashboard and admin never crash without a session", async ({ page }) => {
  for (const path of ["/dashboard", "/admin"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBeLessThan(500);
  }
});

test("profile has a report link and the report form is not indexed", async ({ page }) => {
  await page.goto("/tutor/nimal-perera-combined-maths-kandy");
  const report = page.getByRole("link", { name: "Report this profile" });
  await expect(report).toBeVisible();
  const href = await report.getAttribute("href");
  if (href?.startsWith("/")) {
    await page.goto(href);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Report this profile");
    await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/);
  }
});

test("call button counts taps without client JavaScript", async ({ page }) => {
  await page.goto("/tutor/nimal-perera-combined-maths-kandy");
  const call = page.getByRole("link", { name: /^Call/ }).first();
  await expect(call).toHaveAttribute(
    "ping",
    /\/api\/track\?t=nimal-perera-combined-maths-kandy&e=call/,
  );
});
