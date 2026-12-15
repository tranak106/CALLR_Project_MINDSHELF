# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: learner-flow.spec.ts >> full learner journey: unique username -> read lesson -> quiz (MCQ + 4-block ordering) -> save word -> Leitner review
- Location: tests/e2e/learner-flow.spec.ts:3:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('dialog')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('dialog') with timeout 5000ms
  - waiting for getByRole('dialog')

```

```yaml
- link "Skip to content":
  - /url: "#main"
- banner:
  - link "MindShelf":
    - /url: /
  - navigation "Primary":
    - 'button "Colour theme: Auto. Switch to Light."': Auto
    - link "Filter the library":
      - /url: /?filters=open#library
    - link "Your account and progress":
      - /url: /me
- main:
  - heading "Pick a volume from the shelves." [level=1]
  - link "Flashcard review →":
    - /url: /review
  - region "Filter by theme":
    - button "All (10)" [pressed]
    - button "Education"
    - button "Environment"
    - button "History"
    - button "Maths"
    - button "Science"
    - button "Society"
  - paragraph: 10 unlocked · 12 locked
  - paragraph: Drag the bookcase to rotate in 3D · Hover a book to pull it out
  - group "3D shelf rotation":
    - button "Rotate shelf left": ⟲ Left
    - button "Reset 3D" [disabled]
    - button "Rotate shelf right": Right ⟳
  - list "Education, Environment, History bookshelf":
    - listitem:
      - button "Discover the secrets of learning EDU01 (4 scenes)"
    - listitem:
      - button "Explore the secrets behind human languages EDU02 (4 scenes)"
    - listitem:
      - button "TO BE UPDATED EDU03 (Locked — to be updated)"
    - listitem:
      - button "TO BE UPDATED EDU04 (Locked — to be updated)"
    - listitem:
      - 'button "Follow the Carbon: How can small everyday choices change the carbon footprint of a whole community? ENV01 (5 scenes)"'
    - listitem:
      - button "Trace the journey of freshwater ENV02 (4 scenes)"
    - listitem:
      - button "TO BE UPDATED (ENV03, Locked — to be updated)"
    - listitem:
      - button "TO BE UPDATED (ENV04, Locked — to be updated)"
    - listitem:
      - button "Discover an extraordinary wartime supply route HIS01 (4 scenes)"
    - listitem:
      - button "TO BE UPDATED HIS02 (Locked — to be updated)"
    - listitem:
      - button "TO BE UPDATED HIS03 (Locked — to be updated)"
  - link "Education 2":
    - /url: /theme/education
  - link "Environment 2":
    - /url: /theme/environment
  - link "History 1":
    - /url: /theme/history
  - list "Maths, Science, Society bookshelf":
    - listitem:
      - button "Understand the language of computers MAT01 (4 scenes)"
    - listitem:
      - button "TO BE UPDATED (MAT02, Locked — to be updated)"
    - listitem:
      - button "TO BE UPDATED (MAT03, Locked — to be updated)"
    - listitem:
      - 'button "The Secret Inside the Trumpet: How does it make sounds? SCI01 (5 scenes)"'
    - listitem:
      - button "Explore the physics of football SCI02 (4 scenes)"
    - listitem:
      - button "Uncover the age of our planet SCI03 (4 scenes)"
    - listitem:
      - button "TO BE UPDATED SCI04 (Locked — to be updated)"
    - listitem:
      - button "TO BE UPDATED SCI05 (Locked — to be updated)"
    - listitem:
      - button "Explore salt's surprising historical power SOC01 (4 scenes)"
    - listitem:
      - button "TO BE UPDATED (SOC02, Locked — to be updated)"
    - listitem:
      - button "TO BE UPDATED (SOC03, Locked — to be updated)"
  - link "Maths 1":
    - /url: /theme/maths
  - link "Science 3":
    - /url: /theme/science
  - link "Society 1":
    - /url: /theme/society
- contentinfo:
  - paragraph: MindShelf · English Across Subjects
  - paragraph: Lessons synced from Google Sheet
- alert
```

# Test source

```ts
  1  | import { expect, test } from "@playwright/test";
  2  | 
  3  | test("full learner journey: unique username -> read lesson -> quiz (MCQ + 4-block ordering) -> save word -> Leitner review", async ({
  4  |   page,
  5  | }) => {
  6  |   const username = `learner_${Date.now().toString().slice(-6)}`;
  7  | 
  8  |   // 1. Sign up with a unique username (no email collected)
  9  |   await page.goto("/login");
  10 |   await expect(page.getByRole("heading", { name: "Pick a username" })).toBeVisible();
  11 |   await expect(page.locator('input[type="email"]')).toHaveCount(0);
  12 | 
  13 |   await page.getByLabel(/Username/i).fill(username);
  14 |   await page.getByRole("button", { name: /Claim username/i }).click();
  15 |   await expect(page).toHaveURL(/\/me$/);
  16 |   await expect(page.getByText(`@${username}`)).toBeVisible();
  17 | 
  18 |   // Verify duplicate username is rejected
  19 |   await page.getByRole("button", { name: "Sign out" }).click();
  20 |   await page.goto("/login");
  21 |   await page.getByLabel(/Username/i).fill(username);
  22 |   await page.getByRole("button", { name: /Claim username/i }).click();
  23 |   await expect(page.getByRole("alert").filter({ hasText: "already taken" })).toBeVisible();
  24 | 
  25 |   // Sign back in with the existing username
  26 |   await page.getByRole("tab", { name: "Sign in" }).click();
  27 |   await page.getByRole("button", { name: "Sign in" }).click();
  28 |   await expect(page).toHaveURL(/\/me$/);
  29 | 
  30 |   // 2. Browse library -> select SCI01 spine -> open lesson
  31 |   await page.goto("/");
  32 |   await expect(page.getByRole("heading", { name: /Pick a volume/i })).toBeVisible();
  33 |   await page.getByRole("button", { name: /The Secret Inside the Trumpet/i }).click();
> 34 |   await expect(page.getByRole("dialog")).toBeVisible();
     |                                          ^ Error: expect(locator).toBeVisible() failed
  35 |   await page.getByRole("link", { name: /Open lesson/i }).click();
  36 |   await expect(page).toHaveURL(/\/read\/sci01-/);
  37 |   await expect(page.getByText(/Visual placeholder/i)).toBeVisible();
  38 | 
  39 |   // 3. Save a vocabulary concept (with optional Vietnamese toggle)
  40 |   await page.getByRole("button", { name: /Harmonic series/i }).first().click();
  41 |   const vocabDialog = page.getByRole("dialog");
  42 |   await expect(vocabDialog).toBeVisible();
  43 |   await vocabDialog.getByRole("button", { name: /Show Vietnamese/i }).click();
  44 |   await vocabDialog.getByRole("button", { name: /Save to flashcards/i }).click();
  45 |   await expect(vocabDialog.getByRole("button", { name: /Saved/i })).toBeVisible();
  46 |   await vocabDialog.getByRole("button", { name: "Close", exact: true }).click();
  47 | 
  48 |   // 4. Complete the quiz (3 MCQs + 4-block ordering question)
  49 |   await page.getByRole("tab", { name: /Quiz/i }).click();
  50 | 
  51 |   // Q1 (MCQ)
  52 |   await page.getByRole("radio", { name: /The lips are not buzzing/i }).click();
  53 |   await page.getByRole("button", { name: "Check answer" }).first().click();
  54 | 
  55 |   // Q2 (MCQ)
  56 |   await page.getByRole("radio", { name: /Helps the lips vibrate at certain speeds/i }).click();
  57 |   await page.getByRole("button", { name: "Check answer" }).first().click();
  58 | 
  59 |   // Q3 (MCQ)
  60 |   await page.getByRole("radio", { name: /Lip changes and tube length work together/i }).click();
  61 |   await page.getByRole("button", { name: "Check answer" }).first().click();
  62 | 
  63 |   // Q4 (4-block ordering: lips -> mouthpiece -> tubing -> bell)
  64 |   await page.getByRole("button", { name: "lips", exact: true }).click();
  65 |   await page.getByRole("button", { name: "mouthpiece", exact: true }).click();
  66 |   await page.getByRole("button", { name: "tubing", exact: true }).click();
  67 |   await page.getByRole("button", { name: "bell", exact: true }).click();
  68 |   await page.getByRole("button", { name: "Check order" }).click();
  69 | 
  70 |   await expect(page.getByText(/Score: 4 \/ 4 \(100%\)/)).toBeVisible();
  71 | 
  72 |   // 5. Review the saved flashcard on /review (Box 1 -> Box 2)
  73 |   await page.goto("/review");
  74 |   await expect(page.getByText(/Box 1 of 5/)).toBeVisible();
  75 |   await page.getByRole("button", { name: "Show meaning" }).click();
  76 |   await page.getByRole("button", { name: /Knew it → Box 2/i }).click();
  77 |   await expect(page.getByText(/No flashcards due right now/i)).toBeVisible();
  78 | });
  79 | 
```