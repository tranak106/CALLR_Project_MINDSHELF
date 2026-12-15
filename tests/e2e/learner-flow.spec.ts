import { expect, test } from "@playwright/test";

test("full learner journey: unique username -> read lesson -> quiz (MCQ + 4-block ordering) -> save word -> Leitner review", async ({
  page,
}) => {
  const username = `learner_${Date.now().toString().slice(-6)}`;

  // 1. Sign up with a unique username (no email collected)
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Pick a username" })).toBeVisible();
  await expect(page.locator('input[type="email"]')).toHaveCount(0);

  await page.getByLabel(/Username/i).fill(username);
  await page.getByRole("button", { name: /Claim username/i }).click();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.getByText(`@${username}`)).toBeVisible();

  // Verify duplicate username is rejected
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto("/login");
  await page.getByLabel(/Username/i).fill(username);
  await page.getByRole("button", { name: /Claim username/i }).click();
  await expect(page.getByRole("alert").filter({ hasText: "already taken" })).toBeVisible();

  // Sign back in with the existing username
  await page.getByRole("tab", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/me$/);

  // 2. Browse library -> select SCI01 spine -> open lesson
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Pick a volume/i })).toBeVisible();
  const trumpetBtn = page.getByRole("button", { name: /The Secret Inside the Trumpet/i });
  await trumpetBtn.focus();
  await trumpetBtn.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("link", { name: /Open lesson/i }).click();
  await expect(page).toHaveURL(/\/read\/sci01-/);
  await expect(page.getByText(/Visual placeholder/i)).toBeVisible();

  // 3. Save a vocabulary concept (with optional Vietnamese toggle)
  await page.getByRole("button", { name: /Harmonic series/i }).first().click();
  const vocabDialog = page.getByRole("dialog");
  await expect(vocabDialog).toBeVisible();
  await vocabDialog.getByRole("button", { name: /Show Vietnamese/i }).click();
  await vocabDialog.getByRole("button", { name: /Save to flashcards/i }).click();
  await expect(vocabDialog.getByRole("button", { name: /Saved/i })).toBeVisible();
  await vocabDialog.getByRole("button", { name: "Close", exact: true }).click();

  // 4. Complete the quiz (3 MCQs + 4-block ordering question)
  await page.getByRole("tab", { name: /Quiz/i }).click();

  // Q1 (MCQ)
  await page.getByRole("radio", { name: /The lips are not buzzing/i }).click();
  await page.getByRole("button", { name: "Check answer" }).first().click();

  // Q2 (MCQ)
  await page.getByRole("radio", { name: /Helps the lips vibrate at certain speeds/i }).click();
  await page.getByRole("button", { name: "Check answer" }).first().click();

  // Q3 (MCQ)
  await page.getByRole("radio", { name: /Lip changes and tube length work together/i }).click();
  await page.getByRole("button", { name: "Check answer" }).first().click();

  // Q4 (4-block ordering: lips -> mouthpiece -> tubing -> bell)
  await page.getByRole("button", { name: "lips", exact: true }).click();
  await page.getByRole("button", { name: "mouthpiece", exact: true }).click();
  await page.getByRole("button", { name: "tubing", exact: true }).click();
  await page.getByRole("button", { name: "bell", exact: true }).click();
  await page.getByRole("button", { name: "Check order" }).click();

  await expect(page.getByText(/Score: 4 \/ 4 \(100%\)/)).toBeVisible();

  // 5. Review the saved flashcard on /review (Box 1 -> Box 2)
  await page.goto("/review");
  await expect(page.getByText(/Box 1 of 5/)).toBeVisible();
  await page.getByRole("button", { name: "Show meaning" }).click();
  await page.getByRole("button", { name: /Knew it → Box 2/i }).click();
  await expect(page.getByText(/No flashcards due right now/i)).toBeVisible();
});
