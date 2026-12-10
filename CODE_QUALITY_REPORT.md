# Code Quality Report

**Project:** SignWorld (`artifacts/sign-world`)
**Branch:** `master`
**Audit date:** 2026-12-10
**Auditor:** OpenCode agent
**Scope:** Addition of Quiz mode + sign images on flashcard fronts, per feature request.

---

## 1. Initial architectural problems

| # | Problem | Location | Principle |
|---|---------|----------|-----------|
| 1 | Quiz options reshuffled on every render (letters jumped position when an option was selected) | `Quiz.tsx` `buildOptions()` called directly in render body | P4, P5 |
| 2 | `MOVING_SIGN_LETTERS` (`['H','J','Y']`) redefined locally in `flashcards.ts` although already exported from `alphabet.ts` | `flashcards.ts` vs `alphabet.ts` | P2, P3 |
| 3 | Quiz CSS used hardcoded `hsl(var(--success, 142 76% 50%))` fallbacks where no `--success` token exists in the theme | `index.css` quiz block | P1, P2 |
| 4 | Unnecessary `restartRef` indirection + `useRef` around a stable `handleRestart` callback | `Quiz.tsx` | P4, P5 |
| 5 | Deeply nested ternaries for conditional class variants | `Quiz.tsx` | P4 |
| 6 | Unused `motion` import from framer-motion | `Quiz.tsx` | P5 |
| 7 | No test coverage for quiz data layer | `quiz.ts` had no test | P13 |

Pre-existing user changes (preserved, not modified):
- `app-shell.tsx` — added Flashcards nav link
- `package.json` — added `dev` / `dev:api` scripts

---

## 2. Duplicate code identified and consolidated

| Duplicate | Resolution |
|-----------|------------|
| `MOVING_SIGN_LETTERS = new Set(['H','J','Y'])` existed in both `alphabet.ts` (alphabet-learning) and `flashcards.ts` (alphabet-flashcards) | Removed the local definition in `flashcards.ts`; now imports the single shared constant from `../../alphabet-learning/data/alphabet.ts` |

No duplicate components, CSS selectors, or layout structures introduced. Verified `home.tsx` has a single `sw-home-modules` section containing both the flashcards and quiz cards.

---

## 3. CSS conflicts resolved

| Issue | Fix |
|-------|-----|
| Hardcoded `--success` / `--success-foreground` fallbacks (token does not exist in theme) | Replaced with existing theme tokens: `--secondary` / `--secondary-foreground` (correct), `--destructive` / `--destructive-foreground` (wrong) |
| `!important` declarations | None introduced. The only `!important` in `index.css` (line 384) is pre-existing and untouched |
| Specificity hacks / conflicting classes | None |

---

## 4. Shared components improved

- **`Flashcard.tsx`**: sign image now renders on the front (letter) face for all letters that have a static sign image (H, J, Y excluded — moving-sign videos only), behind the capital/lowercase letter.
- **`flashcards.ts`**: `Flashcard` interface gained optional `signImage`; populated from shared `MOVING_SIGN_LETTERS` constant.
- **`flashcards.test.ts`**: extended to assert every declared `signImage` file exists on disk.

---

## 5. Dead code safely removed

- Removed unused `import { motion } from 'framer-motion'` in `Quiz.tsx`.
- Removed unnecessary `useRef` + `restartRef` indirection; `useImperativeHandle` now exposes the stable `handleRestart` callback directly.

No commented-out legacy code or unreachable code remains in the files touched.

---

## 6. Type safety improvements

- All components and data functions fully typed (TypeScript strict).
- No `any` types, no `@ts-ignore`, no `@ts-nocheck`, no unsafe assertions.
- `Quiz` exposed via `forwardRef<QuizExposed, {}>` with explicit `QuizExposed` shape (`{ restart: () => void }`).
- Nullable `current` and `signImage` handled with guards (`current && current.signImage && ...`).

`tsc -p tsconfig.json --noEmit` passes clean (exit code 0).

---

## 7. Performance improvements

- `buildOptions()` result memoized with `useMemo` keyed on `current.letter` — options are computed once per question instead of on every render, eliminating the letter-position-jumping bug and unnecessary recalculations.
- `handleRestart`, `handleNext`, `handleSelect` wrapped in `useCallback` with correct dependency arrays.
- Production build (`vite build`) succeeds; only pre-existing chunk-size warning (>500 kB), unrelated to these changes.

---

## 8. Files created, modified, deleted

### Created
- `artifacts/sign-world/src/modules/alphabet-quiz/data/quiz.ts` — quiz data layer (card pool, question picker, option builder)
- `artifacts/sign-world/src/modules/alphabet-quiz/data/quiz.test.ts` — 5 unit tests for quiz data
- `artifacts/sign-world/src/modules/alphabet-quiz/components/Quiz.tsx` — quiz component (forwardRef, options, feedback, results)
- `artifacts/sign-world/src/pages/quiz.tsx` — quiz page wrapper + New round button wired to `Quiz.restart()`

### Modified
- `artifacts/sign-world/src/modules/alphabet-tracing/lib/progress.ts` — added `resetTracingProgress()`; `MOVING_SIGN_LETTERS` import fix
- `artifacts/sign-world/src/main.tsx` — calls `resetTracingProgress()` on every app (re)load
- `artifacts/sign-world/src/modules/alphabet-flashcards/data/flashcards.ts` — added `signImage`, import shared `MOVING_SIGN_LETTERS`
- `artifacts/sign-world/src/modules/alphabet-flashcards/components/Flashcard.tsx` — render sign image on front face
- `artifacts/sign-world/src/modules/alphabet-flashcards/data/flashcards.test.ts` — assert sign image files exist
- `artifacts/sign-world/src/index.css` — `.sw-quiz-*` styles + `.sw-flashcard-sign`; replaced hardcoded color fallbacks with theme tokens
- `artifacts/sign-world/src/App.tsx` — registered `/flashcards` and `/quiz` routes
- `artifacts/sign-world/src/pages/home.tsx` — added "Sign Quiz" module card to existing `sw-home-modules` section

### Deleted
- None.

### Preserved (pre-existing user changes, not touched)
- `artifacts/sign-world/src/components/app-shell.tsx`
- `package.json`

---

## 9. Test commands executed and actual results

| Command | Result |
|---------|--------|
| `npx tsc -p tsconfig.json --noEmit` (sign-world) | PASS — exit code 0 |
| `node --experimental-strip-types src/modules/alphabet-quiz/data/quiz.test.ts` | PASS — 5/5 tests |
| `node --experimental-strip-types src/modules/alphabet-flashcards/data/flashcards.test.ts` | PASS — 2/2 tests |
| `npx vite build --config vite.config.ts` (PORT=5173 BASE_PATH=/) | PASS — built in 4.93s (pre-existing chunk-size warning only) |

No ESLint is configured in this repository, so no lint run was applicable.

---

## 10. Existing unresolved issues

- The build (`vite build`) requires `PORT` and `BASE_PATH` environment variables (Replit-specific config in `vite.config.ts`); this is pre-existing and unrelated to these changes.
- No ESLint/Prettier tooling is configured in the repository.
- The quiz has no persisted high score (state resets on navigation/refresh) — intentional scope boundary, not a regression.
- Tracing progress now resets on every website reload (cleared from localStorage on app mount), per user request.

---

## 11. Remaining technical debt

- Quiz progress/score is local component state only (no localStorage persistence). Acceptable for v1; could be elevated to the existing `alphabet-tracing/lib/progress.ts` pattern later.
- `buildOptions` uses `Math.random() - 0.5` shuffle (same approach as existing `shuffleFlashcards`), which is not a statistically perfect shuffle but sufficient for a 3-option quiz.

---

## 12. Final readiness assessment

**Verdict: GO**

All required checks executed successfully:
- TypeScript typecheck: PASS
- Unit tests (quiz + flashcards): PASS (7/7)
- Production build: PASS
- No `!important`, no duplicate code, no hardcoded color tokens, no unused imports, no dead code
- Pre-existing user changes preserved
- Single source of truth established for `MOVING_SIGN_LETTERS` and color tokens
- Bug fixed (options no longer reshuffle on selection); "New round" button now functional
