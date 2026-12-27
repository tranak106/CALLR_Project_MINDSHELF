import { expect, test } from "@playwright/test";

test("the journal opens, turns and closes on the landing page", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Review journal" });
  const journal = page.getByRole("dialog", { name: "Your journal" });

  await button.click();
  await expect(journal.getByRole("heading", { name: /journey/ })).toBeVisible();

  await journal.getByRole("button", { name: "Next page" }).click();
  const note = journal.getByLabel("One thing I learned").first();
  await note.fill("Sleep helps memory");

  await journal.getByRole("button", { name: "close", exact: true }).click();
  await expect(journal).toBeHidden();
  await expect(button).toBeFocused();
  await expect(page).toHaveURL(/\/$/);

  // What was written is still there, and Escape closes the journal too.
  await button.click();
  await journal.getByRole("button", { name: "Next page" }).click();
  await expect(note).toBeVisible();
  await expect(note).toHaveValue("Sleep helps memory");
  await page.keyboard.press("Escape");
  await expect(journal).toBeHidden();
});

test("clicking the right side turns forward and the left side turns back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Review journal" }).click();
  const journal = page.getByRole("dialog", { name: "Your journal" });
  const summary = journal.getByRole("heading", { name: /journey/ });
  const lesson = journal.getByRole("heading", { name: "Words", exact: true }).first();
  const box = (await journal.boundingBox())!;
  const click = (x: number) => page.mouse.click(box.x + box.width * x, box.y + box.height * 0.5);

  await expect(summary).toBeVisible();
  await click(0.25); // nothing before the first page
  await expect(summary).toBeVisible();

  await click(0.75);
  await expect(lesson).toBeVisible();
  await expect(summary).toBeHidden();

  // Writing a note must not turn the page.
  await journal.getByLabel("One thing I learned").first().click();
  await expect(lesson).toBeVisible();

  await journal.getByText("Not finished yet").first().click();
  await expect(summary).toBeVisible();
  await expect(lesson).toBeHidden();

  await page.keyboard.press("ArrowRight");
  await expect(lesson).toBeVisible();
});
