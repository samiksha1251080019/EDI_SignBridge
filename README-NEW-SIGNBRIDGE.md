# SignBridge – Child-friendly learning system

This redesigned version keeps the original React + Vite + TypeScript application and its supplied alphabet, flashcard, ISL image/video, and tracing modules.

## Run locally

From the repository root:

```powershell
pnpm install
cd artifacts/sign-world
$env:PORT="5173"; $env:BASE_PATH="/"; pnpm dev
```

Open the localhost URL printed by Vite.

## Main sections

- Home: child-friendly learning dashboard, daily goal and activity cards.
- Visual learning: vocabulary categories, picture cards, meanings, example sentences, bookmarks, and ISL alphabet sign connection where supplied.
- Learn A–Z: original alphabet-learning workspace.
- Sign library: supplied ISL alphabet images and the supplied H/J/Y videos.
- Writing studio: original guided tracing workspace.
- Reading corner: illustrated short stories and comprehension activities.
- Games: picture-word matching.
- Word cards and Sign quiz: original modules.
- My progress: browser-local activity and reward summary.
- Teacher space: local resource entry and a simple learner activity overview.
- Settings: language preference, learning level, larger text and reduced motion.

## Important implementation notes

- Student activity counters, bookmarks, preferences, and teacher-created resource cards are stored in the current browser using localStorage. They are not synchronized between devices.
- The teacher view is a frontend prototype, not authenticated role-based access control.
- Hindi and Marathi are preference options; complete translated interface/content packs still need to be supplied.
- Offline support/service-worker caching and a shared multi-student backend are not configured in this frontend-only build.
- ISL signs must be verified with qualified Indian Sign Language educators. Where a word-level sign video is not supplied, the interface clearly indicates that an educator can add a verified demonstration rather than inventing a sign.
- The original project contains static ISL images for the letters in its dataset and videos for H, J and Y.
