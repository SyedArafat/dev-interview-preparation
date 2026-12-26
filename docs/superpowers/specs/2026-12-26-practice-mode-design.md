# Practice Mode — Design (v1)

Date: 2026-12-26
Status: Approved by user

## Goal
Add a sign-in-only practice mode that turns the question bank into a study tool using active recall and spaced repetition, instead of passive reading.

## Decisions
- **Access:** sign-in required (Google sign-in via `useAuth()`). Progress lives only in Firestore; no guest or localStorage migration.
- **Grading (v1):** flashcards. The user reveals the full existing answer and self-rates. Key points and short answers are deferred to v2.
- **Scheduler:** FSRS via `ts-fsrs`, wrapped in our own `scheduler` module so it can be swapped.
- **Existing localStorage "done" marks:** not imported (they mean "read", not "remembered").

## Project conventions followed
(from `.github/copilot-instructions.md`)
- React 18 function components and hooks; one hook per data concern (`useReviews`, `usePracticeSession`).
- Auth state via `useAuth()` only; no prop drilling.
- Plain CSS, BEM-ish naming (`practice-card__header--open`), CSS custom properties, theme via `data-theme`.
- lucide-react for icons; Firebase client SDK only (`db`, `auth` from `lib/firebase.js`).
- Respect soft delete: questions with `deletedAt` are excluded (same rule as `useQuestions`).
- Queries stay single-`where` to avoid composite indexes; filtering and sorting happen client-side.
- After shipping: update `.github/copilot-instructions.md` (collections, routes, structure) and `README.md`.

## Scope
### In v1
- `/practice` route (redirects to `/login` when signed out).
- Setup screen: shows due/new counts; modes Smart review, Quick 10, Weak spots; topic and difficulty filters; new-cards-per-day cap (default 10).
- Card loop: question shown, answer hidden; optional "type your answer" box; Space reveals the answer (existing Markdown renderer); rate Again/Hard/Good/Easy with keys 1-4; buttons show next interval (e.g. "Good · 4d").
- Summary: accuracy, count by rating, weakest topics, "redo missed" button.
- Home/header entry: "Practice · N due".
- Streak and daily counters.

### Out of scope (v2)
Mock interview/timer mode, key-points checklist grading, stats charts, AI grading.

## Flow
1. `/practice` -> auth check -> Setup.
2. Setup builds a queue: due cards first, then new cards (capped), interleaved across topics.
3. Card loop over the queue; each rating updates the card's FSRS state in memory.
4. Reviews are flushed to Firestore as a batch every 10 cards and at session end.
5. Summary screen; "redo missed" starts a new session from Again/Hard cards.

## Data
New subcollections under the existing `users/{uid}` document (root collections unchanged):
- `users/{uid}/reviews/{questionId}`: `topicId`, `due`, `stability`, `difficulty`, `reps`, `lapses`, `state`, `lastReview`, `questionUpdatedAt`.
  - Reset rule: if the question's `updatedAt` is newer than `questionUpdatedAt`, the card is treated as new. `updatedAt` is only set by `EditQuestion`; a missing value counts as 0.
- `users/{uid}/practice/stats`: streak, last practice date, daily new/review counters.
- Rules: add owner-only read/write matches for both subcollections with field validation. The existing `users/{uid}` rules (`update: if false`) stay unchanged, because subcollection rules are matched separately.

## Code layout (`client/src/`)
- `lib/scheduler.js` — pure FSRS wrapper (rate, next intervals).
- `lib/practiceQueue.js` — pure queue builder (due, new cap, interleave, filters, weak spots).
- `hooks/useReviews.js` — Firestore reads and batched writes with retry.
- `hooks/usePracticeSession.js` — session state machine.
- `pages/practice/` — `PracticeSetup`, `PracticeCard`, `PracticeSummary` and `Practice.css`.
- Edits: `App.jsx` route, `Header` and `HomePage` entry points, `firestore.rules`.
- Tests: Vitest (new dev dependency; the client has only ESLint today) for `scheduler`, `practiceQueue`, and the question-edited reset rule.

## Error handling
- Failed or offline writes keep pending reviews in memory, retry, and show a "not saved" banner.
- Deleted questions are skipped.
- Empty queue shows an "all caught up" state with the next due time.
- Questions are fetched per selected topic and cached for the session (no full-bank load).

## Testing
- Unit tests (Vitest) for pure modules.
- `npm run lint` and `npm run build` must pass.
- Manual verification of the full flow with a signed-in user; Firestore rules checked with the emulator if available, otherwise reviewed manually.
