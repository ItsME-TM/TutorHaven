import { expect, test } from "@playwright/test";

test("the search box suggests subjects and towns", async ({ page }) => {
  await page.goto("/");
  const box = page.getByRole("combobox", { name: "Subject, town or tutor name" });
  const listId = await box.getAttribute("list");
  await expect(page.locator(`#${listId} option[value="Physics in Jaffna"]`)).toHaveCount(1);
});

test("a search with no exact match shows the closest tutors", async ({ page }) => {
  await page.goto("/search?q=physics+jaffna+saturday");
  await expect(page.getByText(/^0 results/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Physics tutors in Jaffna" })).toBeVisible();
  await expect(page.locator("article").first()).toBeVisible();
});

test("a parent can call or WhatsApp straight from the results", async ({ page }) => {
  await page.goto("/search?q=combined+maths+kandy");
  const card = page.locator("article").filter({ hasText: "Nimal Perera" }).first();
  const call = card.getByRole("link", { name: "Call Nimal Perera" });
  await expect(call).toHaveAttribute("href", /^tel:\+94/);
  await expect(call).toHaveAttribute("ping", /e=call&p=listing/);
  // The buttons sit above the card's own link, so a tap reaches them.
  await call.click({ trial: true });
  await card.getByRole("link", { name: "WhatsApp Nimal Perera" }).click({ trial: true });
});

test("the message form starts with a greeting and hides optional fields", async ({ page }) => {
  await page.goto("/tutor/nimal-perera-combined-maths-kandy/message");
  const form = page.getByRole("form", { name: "Message the tutor" });
  await expect(form.getByLabel("Message")).toHaveValue(/^Hello Nimal Perera/);
  await expect(form.getByLabel("Email")).toBeHidden();
  await form.getByText("No phone number, or want to add the grade?").click();
  await expect(form.getByLabel("Email")).toBeVisible();
});

test("the one-page setup never crashes without a session", async ({ page }) => {
  const response = await page.goto("/dashboard/setup");
  expect(response?.status()).toBeLessThan(500);
  await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/);
});

test("tutors can reach sign-up from the header on every screen size", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "For tutors" }).click();
  await expect(page).toHaveURL(/\/join$/);
  await expect(page.getByRole("heading", { level: 1, name: /Get more students/ })).toBeVisible();
});

test("the phone menu opens, goes to a page and closes", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Wider screens show these links in the header");
  await page.goto("/");
  await page.getByRole("button", { name: "Menu" }).click();
  const menu = page.getByRole("navigation", { name: "More pages" });
  await menu.getByRole("link", { name: "Map" }).click();
  await expect(page).toHaveURL(/\/map$/);
  await expect(menu).toBeHidden();
});

test("old edit profile addresses still lead to the new pages", async ({ request }) => {
  const response = await request.get("/dashboard/profile/photo", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toBe("/dashboard/profile/about");
});

test("a tutor is on the first screen of a subject page and of the search results", async ({
  page,
}) => {
  for (const path of ["/maths-tuition", "/search?q=maths+kandy"]) {
    await page.goto(path);
    await expect(page.locator("main article").first()).toBeInViewport({ ratio: 0.9 });
  }
});

test("a tutor profile shows the key facts in one box, with one Call button", async ({ page }) => {
  await page.goto("/tutor/nimal-perera-combined-maths-kandy");
  const facts = page.getByRole("region", { name: "Key facts" });
  for (const label of ["Subjects", "Where", "Medium", "Fees"]) {
    await expect(facts.getByRole("term").filter({ hasText: label })).toBeVisible();
  }
  // Related tutors further down have their own Call buttons with their names.
  await expect(page.getByRole("link", { name: /^Call 0/ })).toHaveCount(1);
});
