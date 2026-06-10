import { test, expect } from "@playwright/test";

test.describe("Customer flow", () => {
  test("homepage loads and navigates to order wizard", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("button-start-repair")).toBeVisible();
    await page.getByTestId("button-start-repair").click();
    await expect(page.getByTestId("step-device")).toBeVisible();
  });

  test("order wizard step 1 device selection", async ({ page }) => {
    await page.goto("/start");
    await expect(page.getByTestId("select-device")).toBeVisible();
  });
});