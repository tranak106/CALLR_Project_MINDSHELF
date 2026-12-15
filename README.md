# MindShelf — English Across Subjects

An editorial, visual English-learning library built for the **CALLR (Computer-Assisted Language Learning and Research)** course.

Lessons are organized as a private library of wooden bookcases — one per subject theme (`Education`, `Environment`, `History`, `Maths`, `Science`, `Society`) — synced from the Google Sheet **`english_across_subjects_template_v3`**.

---

## Features (MVP)

- **2D Library (`/` and `/theme/[slug]`):**
  - Pure-data `<Bookshelf books={...} onSelect={...} />` component (`src/components/Bookshelf.tsx`) so a Three.js 3D renderer can be swapped in later without changing page or data code.
  - Vertical book spines styled from `cover_style`, hover lift, completion tick (`✓`), horizontal scrolling on mobile, full keyboard navigation (`←`/`→`/`Home`/`End`, `Enter` to open, `Esc` to close), and theme filtering.
- **Visual Lesson Player (`/read/[slug]`):**
  - Server-rendered lesson pages with a modular placeholder `<SceneVisual />` stage (`src/components/SceneVisual.tsx`) displaying each scene's title and `DiagramRef` prompt, ready to swap in bespoke graphics or animations later.
  - Composed scene text shown as synced, toggleable **subtitles** with adjustable font size (`A− / A / A+`), comfortable ~68ch reading measure, and an optional **Full transcript** view.
- **Inline Checkpoints, 4-Block Ordering & Quiz Scoring:**
  - Comprehension checkpoints appear after their linked scenes, plus the end-of-lesson Hook/Review question.
  - Supports both **multiple-choice (MCQ)** and **4-block ordering** questions (e.g. `SCI01`: *lips → mouthpiece → tubing → bell*) graded by exact sequence with immediate explanations.
- **Vocabulary Popover (EN + optional VI) & 5-Box Leitner Flashcards (`/review`):**
  - Tap/click any highlighted concept in subtitles, transcript, or the **Concepts worth noticing** strip to view its English definition, toggle the optional Vietnamese gloss, read the passage example, and save to flashcards.
  - 5-box Leitner scheduler (`1, 2, 4, 7, 14` days): correct recall promotes up one box (capped at 5); missed recall returns the card to Box 1.
- **Username-Only Learner Accounts (`/login`, `/me`):**
  - Collects **no email address** — learners claim any available unique username (`3–24` characters) and track completed lessons, best quiz scores, and due flashcards on `/me`.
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

Open `http://localhost:3000`. No external database or API keys are required for local development — lessons load from `content/sheet-lessons.json` and learner progress/flashcards persist in browser `localStorage`.

### Environment Variables

| Variable | Required? | Purpose |
|---|---|---|
| `APPS_SCRIPT_URL` | Optional | Deployed Google Sheets Apps Script Web App URL. Proxied through `/api/sheet` to avoid browser CORS issues. When omitted, the app runs in local-only mode (`content/sheet-lessons.json` + `localStorage`). |

### Deploy to Vercel
1. Import the GitHub repository in [vercel.com/new](https://vercel.com/new).
2. *(Optional)* Add `APPS_SCRIPT_URL` under **Project Settings → Environment Variables**.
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
