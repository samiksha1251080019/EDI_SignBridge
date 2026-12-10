# SignBridge Complete Combined System

This package combines the original SignWorld-updated project and the SignBridge Kids Learning System.

## What is included

### Redesigned child-friendly experience
- Student home dashboard and responsive navigation
- Visual vocabulary learning and category browsing
- ISL sign library
- Alphabet learning, tracing studio, flashcards and quizzes
- Reading corner and comprehension activities
- Picture matching games
- Progress dashboard, achievements and settings
- Teacher space for locally managed learning resources

### Preserved original project capabilities
- Story-based sign lessons and story player
- Camera-based sign practice/check
- Learner profiles and learner switching
- Adaptive learning and learner analytics utilities
- Teacher dashboard, learner detail and sample recorder components
- Sign-recognition/classifier modules and landmark dataset
- MediaPipe hand-tracking runtime assets
- Original ISL media, flashcards, videos and supporting datasets
- API server, shared libraries, scripts and project documentation

## Run locally (Windows PowerShell)

From the outer `SignWorld-main` folder:

```powershell
pnpm install
pnpm dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

If you prefer to run only the frontend package:

```powershell
cd artifacts/sign-world
pnpm install
pnpm dev
```

## Additional routes
- `/stories` — story-based sign lessons
- `/stories/:id` — individual story player
- `/check` — camera-based sign practice
- `/teacher/advanced` — original advanced teacher dashboard

## Notes and limitations
- Browser-local features (such as local progress, bookmarks and teacher-created resources) are stored in localStorage and are not automatically shared between devices.
- Camera-based sign checking requires camera permission and a supported browser. Its recognition capability is limited to the letters supported by the bundled classifier/data.
- The bundled ISL media is retained as supplied. A missing word-level sign should be added only from a verified Indian Sign Language source.
- This is a combined development project, not a claim that every feature has been production-tested. Run the commands above and use the browser console/terminal to identify any environment-specific issues.
