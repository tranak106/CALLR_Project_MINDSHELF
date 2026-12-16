import { expect, test } from "@playwright/test";

test("full learner journey: unique username -> locked Practice -> inline checkpoints -> 10-question Practice Test + retry missed -> Gold medal -> Leitner review", async ({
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

  // Sign back in
  await page.getByRole("tab", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/me$/);

  // 2. Browse 3D library -> select SCI01 spine -> open lesson
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Pick a volume/i })).toBeVisible();
  const trumpetBtn = page.getByRole("button", { name: /The Secret Inside the Trumpet/i });
  await trumpetBtn.focus();
  await trumpetBtn.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("link", { name: /Open lesson/i }).click();
  await expect(page).toHaveURL(/\/read\/sci01-/);

  // 3. Verify Practice tab is hard-locked before answering all 4 inline checkpoints
  const lockedPracticeTab = page.getByRole("tab", { name: /Locked · Practice/i });
  await expect(lockedPracticeTab).toBeDisabled();

  // Save a vocabulary concept (with optional Vietnamese toggle)
  await page.getByRole("button", { name: /Harmonic series/i }).first().click();
  const vocabDialog = page.getByRole("dialog");
  await expect(vocabDialog).toBeVisible();
  await vocabDialog.getByRole("button", { name: /Show Vietnamese/i }).click();
  await vocabDialog.getByRole("button", { name: /Save to flashcards/i }).click();
  await expect(vocabDialog.getByRole("button", { name: /Saved/i })).toBeVisible();
  await vocabDialog.getByRole("button", { name: "Close", exact: true }).click();

  // 4. Answer all 4 inline Learn checkpoints across scenes (Scene 1, Scene 3, Scene 5 + Hook)
  // Scene 1 checkpoint
  await page.getByRole("radio", { name: /The lips are not buzzing/i }).click();
  await page.getByRole("button", { name: "Check answer" }).click();

  // Scene 3 checkpoint
  await page.getByRole("tab", { name: "Scene 3" }).click();
  await page.getByRole("radio", { name: /Helps the lips vibrate at certain speeds/i }).click();
  await page.getByRole("button", { name: "Check answer" }).click();

  // Still locked at 2/4 checks
  await expect(page.getByRole("tab", { name: /Locked · Practice \(2\/4 checks\)/i })).toBeDisabled();

  // Scene 5 checkpoint + Hook ordering check
  await page.getByRole("tab", { name: "Scene 5" }).click();
  await page.getByRole("radio", { name: /Lip changes and tube length work together/i }).click();
  await page.getByRole("button", { name: "Check answer" }).click();

  await page.getByRole("button", { name: "lips", exact: true }).click();
  await page.getByRole("button", { name: "mouthpiece", exact: true }).click();
  await page.getByRole("button", { name: "tubing", exact: true }).click();
  await page.getByRole("button", { name: "bell", exact: true }).click();
  await page.getByRole("button", { name: "Check order" }).click();

  // Practice tab is now unlocked!
  const practiceTab = page.getByRole("tab", { name: /Practice \(0\/10\)/i });
  await expect(practiceTab).toBeEnabled();
  await page.getByRole("button", { name: /Start Practice Test/i }).first().click();

  // 5. Complete the 10-question Practice Test (intentionally miss Task 04 first to test retry-missed)
  const task = (num: string) => page.getByRole("region", { name: `Task ${num}` });

  // Task 01 (MCQ)
  await task("01").getByRole("radio", { name: /Elasticity or ability to spring back/i }).click();
  await task("01").getByRole("button", { name: "Check answer" }).click();

  // Task 02 (MCQ)
  await task("02").getByRole("radio", { name: /By tightening the lips/i }).click();
  await task("02").getByRole("button", { name: "Check answer" }).click();

  // Task 03 (MCQ)
  await task("03").getByRole("radio", { name: /A\.\s*Bell/i }).click();
  await task("03").getByRole("button", { name: "Check answer" }).click();

  // Task 04 (True/False) -> intentionally pick True (wrong) so it is marked Needs Practice
  await task("04").getByRole("radio", { name: "True" }).click();
  await task("04").getByRole("button", { name: "Check answer" }).click();
  await expect(task("04").getByText("Needs Practice")).toBeVisible();

  // Task 05 (True/False)
  await task("05").getByRole("radio", { name: "True" }).click();
  await task("05").getByRole("button", { name: "Check answer" }).click();

  // Task 06 (Gap-fill)
  await task("06").getByPlaceholder(/Type the missing word/i).fill("competition");
  await task("06").getByRole("button", { name: "Check answer" }).click();

  // Task 07 (Gap-fill)
  await task("07").getByPlaceholder(/Type the missing word/i).fill("performance");
  await task("07").getByRole("button", { name: "Check answer" }).click();

  // Task 08 (Reorder)
  await task("08").getByRole("button", { name: "Player blows through pressed lips" }).click();
  await task("08").getByRole("button", { name: "Lips buzz into mouthpiece" }).click();
  await task("08").getByRole("button", { name: "Air vibrates inside tubing" }).click();
  await task("08").getByRole("button", { name: "Bell projects sound across hall" }).click();
  await task("08").getByRole("button", { name: "Check order" }).click();

  // Task 09 (Full-sentence Comprehension)
  await task("09")
    .getByPlaceholder(/Write a full sentence/i)
    .fill(
      "Pressing a valve redirects the air through extra tubing, lengthening the air path to produce a lower note while players stretch or tighten their lips.",
    );
  await task("09").getByRole("button", { name: "Submit sentence" }).click();
  await expect(task("09").getByText(/Full marks \(6 \/ 6 pts\)/)).toBeVisible();

  // Task 10 (Full-sentence Comprehension)
  await task("10")
    .getByPlaceholder(/Write a full sentence/i)
    .fill(
      "A trombone uses a movable slide to lengthen its tube, whereas a trumpet player reaches higher notes on this musical instrument by tightening their lips.",
    );
  await task("10").getByRole("button", { name: "Submit sentence" }).click();
  await expect(task("10").getByText(/Full marks \(6 \/ 6 pts\)/)).toBeVisible();

  // Score should be 19 / 20 pts (95% -> Silver) with 1 missed question marked for practice
  await expect(page.getByText(/Score: 19 \/ 20 pts \(95%\)/)).toBeVisible();
  await expect(page.getByText(/Silver · 80%\+/)).toBeVisible();

  // Click "Retry missed (1)" and fix Task 04 to upgrade from Silver -> Gold (100%)
  await page.getByRole("button", { name: /Retry missed \(1\)/i }).click();
  await task("04").getByRole("radio", { name: "False" }).click();
  await task("04").getByRole("button", { name: "Check answer" }).click();

  await expect(page.getByText(/Score: 20 \/ 20 pts \(100%\)/)).toBeVisible();
  await expect(page.getByText(/Gold · 100%/)).toBeVisible();

  // 6. Verify Accomplishments on /me and review saved flashcard on /review
  await page.goto("/me");
  await expect(page.getByText("1G · 0S · 0B")).toBeVisible();
  await expect(page.getByText(/Gold medal/i)).toBeVisible();

  await page.goto("/review");
  await expect(page.getByText(/Box 1 of 5/)).toBeVisible();
  await page.getByRole("button", { name: "Show meaning" }).click();
  await page.getByRole("button", { name: /Knew it → Box 2/i }).click();
  await expect(page.getByText(/No flashcards due right now/i)).toBeVisible();
});
