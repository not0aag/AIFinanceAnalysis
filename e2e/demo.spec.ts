import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("demo mode", () => {
  test("landing page sells the product and opens the demo", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /see where money goes/i })).toBeVisible();
    await page.getByRole("link", { name: "Try the demo" }).first().click();
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
    await expect(page.getByText("Demo mode")).toBeVisible();
  });

  test("core dashboard pages render seeded data", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByText("Health score")).toBeVisible();
    await page.goto("/dashboard/transactions");
    await expect(page.getByRole("heading", { name: "Transactions" })).toBeVisible();
    await page.goto("/dashboard/budgets");
    await expect(page.getByRole("heading", { name: "Budgets" })).toBeVisible();
    await page.goto("/dashboard/goals");
    await expect(page.getByRole("heading", { name: "Goals" })).toBeVisible();
    await page.goto("/dashboard/analytics");
    await expect(page.getByRole("heading", { name: "Analytics" })).toBeVisible();
    await page.goto("/dashboard/insights");
    await expect(page.getByRole("heading", { name: "Insights" })).toBeVisible();
    await page.goto("/dashboard/settings");
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  });

  test("adds a transaction, budget, goal, and asks the assistant", async ({ page }) => {
    await page.goto("/dashboard/transactions");
    await expect(page.getByRole("heading", { name: "Transactions" })).toBeVisible();
    await expect(page.getByText("Payroll deposit").first()).toBeVisible();
    await page.getByRole("button", { name: "Add transaction" }).click();
    await page.getByLabel("Amount").fill("18.25");
    await page.getByLabel("Description").fill("Playwright coffee");
    await page.getByRole("button", { name: "Add transaction" }).last().click();
    await expect(page.getByText("Playwright coffee")).toBeVisible();

    await page.goto("/dashboard/budgets");
    await page.getByRole("button", { name: "New budget" }).click();
    await page.getByLabel("Amount").fill("90");
    await page.getByRole("button", { name: "Save budget" }).click();
    await expect(page.getByText("Groceries").first()).toBeVisible();

    await page.goto("/dashboard/goals");
    await page.getByRole("button", { name: "New goal" }).click();
    await page.getByLabel("Name").fill("New laptop");
    await page.getByRole("button", { name: "Save goal" }).click();
    await expect(page.getByText("New laptop")).toBeVisible();

    await page.goto("/dashboard/insights");
    await expect(page.getByRole("heading", { name: "Insights" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Financial health" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Send" })).toBeEnabled();
    await expect(page.getByText("Cedar Court Apartments").first()).toBeVisible();
    await page.getByLabel("Ask a question").fill("What was my last transaction?");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText(/latest transaction/i)).toBeVisible();
  });

  test("imports and exports csv", async ({ page }) => {
    await page.goto("/dashboard/transactions");
    await expect(page.getByText("Payroll deposit").first()).toBeVisible();
    await page.getByRole("button", { name: "Import CSV" }).click();
    await page.setInputFiles('input[type="file"]', {
      name: "bank.csv",
      mimeType: "text/csv",
      buffer: Buffer.from("Date,Description,Amount\n2026-06-18,CSV import snack,-6.40\n"),
    });
    await expect(page.getByRole("cell", { name: "CSV import snack" })).toBeVisible();
    await page.getByRole("button", { name: /Import 1 rows/ }).click();
    await expect(page.getByRole("heading", { name: "Import CSV" })).toHaveCount(0);
    await expect(page.locator("#main").getByText("CSV import snack")).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export CSV" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain("csv");
  });

  test("has no serious accessibility violations on landing and dashboard", async ({ page }) => {
    await page.goto("/");
    const landing = await new AxeBuilder({ page }).analyze();
    expect(
      landing.violations.filter((item) => item.impact === "serious" || item.impact === "critical"),
    ).toEqual([]);

    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
    const dashboard = await new AxeBuilder({ page }).analyze();
    expect(
      dashboard.violations.filter(
        (item) => item.impact === "serious" || item.impact === "critical",
      ),
    ).toEqual([]);
  });
});
