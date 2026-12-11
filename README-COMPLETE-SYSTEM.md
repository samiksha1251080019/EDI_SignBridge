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

## Games arcade update
The Games navigation page now contains eight independent mini-games: Sign Detective, Memory Match, Finger Spelling Challenge, Find the Sign!, Sign Puzzle Builder, What Comes Next?, Emotion Detective, and Build a Sentence! The activities are designed for silent, visual interaction and maintain best-score/completion values in browser local storage. Sign Detective and the fingerspelling activity currently use learning prompts and text/visual clues; connect verified Indian Sign Language (ISL) video assets before describing those prompts as authentic sign demonstrations. The activities are frontend/local-storage based and do not require a backend.

## Sign Quiz expansion (December 2026)
The Sign Quiz has been expanded into a learning hub with four practice modes: Read the Sign (uses available static ISL alphabet handshape images), Picture to Letter, Word Detective, and Letter to Object. Learners can choose Beginner, Explorer, or Challenge difficulty, receive immediate visual feedback, view their score and best streak, see a results summary, and retry missed questions. Quiz totals and the last summary are saved in the browser's localStorage on that device.

Content scope note: the current question bank is based on the project's existing alphabet flashcards. It does not claim to assess full-word ISL vocabulary, grammar, facial expression, or sentence comprehension. Add reviewed ISL media and validated question data before expanding those assessment claims. Moving alphabet signs without static images are excluded from Read the Sign mode.
