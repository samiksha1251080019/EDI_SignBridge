# New features (stories, camera check, adaptive practice, teacher dashboard)

| Feature | Where |
|---|---|
| Story lessons + mini-game | `src/modules/story-lessons`, pages `/stories`, `/stories/:id` |
| Camera sign check | `src/modules/sign-recognition`, page `/check` (also inside stories) |
| Adaptive difficulty | `src/modules/learner/lib/adaptive.ts` (used by quiz + stories) |
| Teacher dashboard | `src/modules/teacher-dashboard`, page `/teacher` |
| Shared progress store | `src/modules/learner` (localStorage key `signworld.learners.v1`) |

## Run
    pnpm install
    pnpm --filter @workspace/sign-world run dev      # http://localhost:5173
    pnpm --filter @workspace/sign-world run test
The camera needs `https://` or `http://localhost`.

## Camera dataset
* `public/data/isl-landmarks.json` – hand landmarks extracted from the 23 reference photos
  (`python scripts/dataset/extract_landmarks.py`, needs `mediapipe==0.10.21`).
* Teacher dashboard → **Sign recorder** captures real samples from your own camera; Export JSON and merge
  the `samples` array into the file above. More samples per letter (different children, distances, lighting) = better accuracy.
* H, J, Y are moving signs: they are quizzed (video) but not camera-checked.
* `python scripts/dataset/make_test_fixtures.py` regenerates the augmented detections used by the accuracy test.

## Known limits
* Accuracy was measured on re-detections of the *same* reference photos (top-1 98.9 %). Real children on real webcams
  will score lower: record samples and tune `MATCH_DISTANCE` / `DEFAULT_LENIENCY` in `lib/classifier.ts`.
* Progress lives in one browser. For many devices, add API routes + Postgres tables (`lib/db`) and call them from `lib/store.ts`.
* The teacher area has no password; add real authentication together with the backend.
