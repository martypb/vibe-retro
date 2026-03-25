import { expect, test } from "@playwright/test";

async function createRetro(page: Parameters<typeof test>[0]["page"], title: string): Promise<string> {
  await page.goto("/");
  await page.getByLabel("Retro title").fill(title);
  await page.getByRole("button", { name: "Create room" }).click();
  await expect(page).toHaveURL(/\/rooms\/.+\/join$/);
  return page.url();
}

test("supports a core retro flow with remembered identity", async ({ browser }) => {
  const facilitatorContext = await browser.newContext();
  const facilitatorPage = await facilitatorContext.newPage();
  const joinUrl = await createRetro(facilitatorPage, "Biweekly Platform Retro");

  await expect(facilitatorPage.getByLabel("Display name")).toBeVisible();
  await facilitatorPage.getByLabel("Display name").fill("Taylor");
  await expect(facilitatorPage.getByRole("button", { name: "Join room" })).toBeVisible();
  await facilitatorPage.getByRole("button", { name: "Join room" }).click();

  await expect(facilitatorPage.getByRole("heading", { name: "Biweekly Platform Retro" })).toBeVisible();
  await expect(facilitatorPage.locator(".profile-chip")).toContainText("Taylor");

  const wellColumn = facilitatorPage.locator(".column").filter({ has: facilitatorPage.getByRole("heading", { name: "What went well" }) });
  const improveColumn = facilitatorPage.locator(".column").filter({ has: facilitatorPage.getByRole("heading", { name: "What could be better" }) });
  const actionsColumn = facilitatorPage.locator(".column").filter({ has: facilitatorPage.getByRole("heading", { name: "Actions" }) });

  const wellAddButton = wellColumn.getByRole("button", { name: "Add card" });
  const improveAddButton = improveColumn.getByRole("button", { name: "Add card" });
  const actionsAddButton = actionsColumn.getByRole("button", { name: "Add card" });

  await expect(wellAddButton).toBeFocused();
  await facilitatorPage.keyboard.press("Tab");
  await expect(improveAddButton).toBeFocused();
  await facilitatorPage.keyboard.press("Tab");
  await expect(actionsAddButton).toBeFocused();
  await facilitatorPage.keyboard.press("Tab");
  await expect(wellAddButton).toBeFocused();

  await wellAddButton.click();
  await expect(wellColumn.getByPlaceholder("Add a card")).toBeFocused();
  await wellColumn.getByPlaceholder("Add a card").fill("Pairing helped unblock delivery");
  await wellColumn.getByPlaceholder("Add a card").press("Enter");

  await improveAddButton.click();
  await improveColumn.getByPlaceholder("Add a card").fill("Need clearer async handoff notes");
  await improveColumn.getByPlaceholder("Add a card").press("Enter");

  await facilitatorPage
    .locator(".card")
    .filter({ hasText: "Pairing helped unblock delivery" })
    .getByRole("button", { name: /Votes: 0. No votes yet/ })
    .click();
  await facilitatorPage.getByRole("button", { name: "Sort by votes" }).click();

  await actionsAddButton.click();
  await actionsColumn.getByPlaceholder("Add a card").fill("[1] Taylor to post async handoff template");
  await actionsColumn.getByPlaceholder("Add a card").press("Enter");
  await expect(actionsColumn.locator(".card-draft")).toHaveCount(0);
  await expect(
    actionsColumn.locator(".card").filter({ hasText: "[1] Taylor to post async handoff template" }).first(),
  ).toBeVisible();

  await facilitatorPage.goto(joinUrl);
  await expect(facilitatorPage).toHaveURL(/\/rooms\/.+$/);
  await expect(facilitatorPage.getByRole("heading", { name: "Biweekly Platform Retro" })).toBeVisible();

  await facilitatorContext.close();
});

test("auto-joins a new room when a remembered profile already exists", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();

  await createRetro(page, "Retro One");
  await page.getByLabel("Display name").fill("Taylor");
  await page.getByRole("button", { name: "Join room" }).click();
  await expect(page.getByRole("heading", { name: "Retro One" })).toBeVisible();

  await createRetro(page, "Retro Two");
  await expect(page).toHaveURL(/\/rooms\/.+$/);
  await expect(page.getByRole("heading", { name: "Retro Two" })).toBeVisible();
  await expect(page.locator(".profile-chip")).toContainText("Taylor");

  await context.close();
});
