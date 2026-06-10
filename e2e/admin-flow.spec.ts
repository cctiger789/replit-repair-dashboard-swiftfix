import { test, expect } from "@playwright/test";

test.describe("Admin flow", () => {
  test("admin login and dashboard", async ({ page }) => {
    await page.goto("/admin/login");
    await page.fill("#username", "admin");
    await page.fill("#password", "swiftfix");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL("**/admin**");
    await expect(page.getByText(/orders|pipeline/i).first()).toBeVisible();
  });

  test("admin payments page accessible after login", async ({ page }) => {
    await page.goto("/admin/login");
    await page.fill("#username", "admin");
    await page.fill("#password", "swiftfix");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.goto("/admin/payments");
    await expect(page.getByText("Payments & Refunds")).toBeVisible();
  });

  test("admin ML page accessible after login", async ({ page }) => {
    await page.goto("/admin/login");
    await page.fill("#username", "admin");
    await page.fill("#password", "swiftfix");
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.goto("/admin/ml");
    await expect(page.getByText("ML Models")).toBeVisible();
  });
});