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
