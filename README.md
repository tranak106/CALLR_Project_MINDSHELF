# MindShelf — English Across Subjects

An editorial, visual English-learning library built for the **CALLR (Computer-Assisted Language Learning and Research)** course.

Lessons are organized as a private library of wooden bookcases — one per subject theme (`Education`, `Environment`, `History`, `Maths`, `Science`, `Society`) — synced from the Google Sheet **`english_across_subjects_template_v3`**.

---

## Features (MVP)

- **Three.js 3D Library (`/` and `/theme/[slug]`):**
  - Interactive WebGL oak bookcase (`src/components/Bookshelf3D.tsx`) with procedural wood grain + bump maps, brass bookends, ceramic vases, a vermilion Pixar desk lamp with manual brightness/warmth dock, accessible keyboard navigation, and ivory Info Card showing status and earned **Gold / Silver / Bronze** medals.
- **Visual Lesson Player (`/read/[slug]`):**
  - Server-rendered lesson pages with a modular placeholder `<SceneVisual />` stage (`src/components/SceneVisual.tsx`) displaying each scene's title and `DiagramRef` prompt.
  - Composed scene text shown as synced, toggleable **subtitles** with adjustable font size (`A− / A / A+`), ~68ch reading measure, and an optional **Full transcript** view.
- **Inline Scene Checkpoints & Hard-Locked 10-Question Practice Test:**
  - Formative comprehension checkpoints appear inline beneath each scene (`Learn` tab).
  - Answering all inline checkpoints unlocks the **10-question Practice Test** (`Practise` tab, 20 points total across **MCQ**, **True/False**, **Gap-fill**, **Reorder**, and **Full-Sentence Comprehension** graded against the sheet's 6-point rubric via Gemini `/api/grade`).
  - Awards **Gold (`100%`)**, **Silver (`80%+`)**, and **Bronze (`70%+`, pass mark)** accomplishments, and marks any missed/partial items for focused **Repeated Practice (`Retry missed`)**.
- **Vocabulary Popover (EN + optional VI) & 5-Box Leitner Flashcards (`/review`):**
  - Tap/click any highlighted concept in subtitles, transcript, or the **Concepts worth noticing** strip to view its English definition, toggle the optional Vietnamese gloss, read the passage example, and save to flashcards.
  - 5-box Leitner scheduler (`1, 2, 4, 7, 14` days): correct recall promotes up one box (capped at 5); missed recall returns the card to Box 1.
- **Username-Only Learner Accounts (`/login`, `/me`):**
  - Collects **no email address** — learners claim any available unique username (`3–24` characters) and track completed lessons, best Practice scores, Gold/Silver/Bronze accomplishments, marked-for-practice questions, and due flashcards on `/me`.
- **Editorial Theme & Accessibility:**
  - Warm paper light theme (`#e7e0d5` / `#1d1b19` / `#fbf8f2`) and dark theme (`#141518` / `#ecebe7` / `#1b1c20`) following `prefers-color-scheme` plus a manual `Auto / Light / Dark` toggle.
  - Respects `prefers-reduced-motion` and passes WCAG AA contrast.

---

## Setup & Local Development

### Prerequisites
- Node.js 22+ and npm
- Python 3.10+ with `openpyxl` (only needed when re-syncing from Google Sheets)

### Run locally
```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Lessons load from `content/sheet-lessons.json` and learner progress/flashcards persist in browser `localStorage` (with optional sync to Google Sheets Apps Script).

### Environment Variables

| Variable | Required? | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Optional (recommended) | Google AI Studio key (`gemini-2.5-flash`) used by `/api/grade` to grade full-sentence Comprehension questions against the `Practise` tab's 6-point rubric (`3 pts understanding + 3 pts wording`). Falls back to deterministic rubric scoring if omitted. |
| `APPS_SCRIPT_URL` | Optional | Deployed Google Sheets Apps Script Web App URL (`MINDSHELF-MASTER_SHEET`). Proxied through `/api/sheet` to avoid browser CORS issues. When omitted, the app runs in local-only mode. |

### Deploy to Vercel
1. Import the GitHub repository in [vercel.com/new](https://vercel.com/new).
2. Add `GEMINI_API_KEY` (and optionally `APPS_SCRIPT_URL`) under **Project Settings → Environment Variables**.
3. Deploy — Next.js App Router builds and pre-renders all theme and lesson pages automatically.

---

## How to Sync or Add a Lesson from the Google Sheet

1. Add or edit a row in **`Learn`** (with `Scene 1:`, `Scene 2:`, ... and **bolded** correct answers in `InteractiveQuestions`) and its matching concepts in **`Understand`** in `english_across_subjects_template_v3`.
2. Export and parse the sheet into `content/sheet-lessons.json`:
   ```bash
   npm run sync:sheet
   # Or from an already downloaded .xlsx file:
   python3 scripts/sync-sheet.py --file /tmp/template_v3.xlsx
   ```
   The sync script reads rich-text bold runs in `InteractiveQuestions` directly to extract answer keys without guesswork.
3. Commit `content/sheet-lessons.json` and push to `main` (Vercel redeploys automatically).

---

## Tests & Quality Checks

```bash
# Unit tests (Vitest: quiz MCQ + 4-block ordering scoring, 5-box Leitner logic)
npm test

# End-to-end test (Playwright: unique username -> duplicate check -> lesson -> vocab save -> quiz -> Leitner review)
npm run build && npm run test:e2e

# Lint & TypeScript
npm run lint
npx tsc --noEmit
```

### Measured Lighthouse Scores (Production Build)
Measured locally against `next start` with headless Chrome:

| Page | Performance | Accessibility |
|---|---:|---:|
| Home (`/`) | **96** | **100** |
| Lesson (`/read/edu01-discover-the-secrets-of-learning`) | **97** | **100** |

---

## Out of Scope for MVP

- **Bespoke scene animations / audio narration:** `<SceneVisual />` is a clean placeholder displaying each scene's `DiagramRef`, and `<audio>` only renders if an `audio_url` is supplied later.
- **3D WebGL / Three.js bookshelf:** `<Bookshelf />` uses a pure-data props interface ready for a 3D swap, while the MVP ships the 2D vertical-spine renderer.
- **Password / OAuth authentication & server-side quiz anti-cheat:** Accounts use lightweight unique usernames suited to classroom/course prototypes; quiz answers are checked client-side for instant feedback.
- **CEFR level tagging & filtering:** Removed per project scope.
- **Teacher admin UI / authoring editor:** Content is authored in the Google Sheet and synced via `npm run sync:sheet`.
