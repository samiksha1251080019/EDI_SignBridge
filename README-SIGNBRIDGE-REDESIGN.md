# SignBridge – refreshed child-friendly frontend

This update keeps the original React + TypeScript + Vite application and its existing alphabet, ISL image/video, flashcard, quiz and tracing resources. It refreshes the shared navigation and student home dashboard, and adds three frontend learning pages: Reading Corner, Play & Learn, and My Progress.

## Run the project

1. Extract the ZIP.
2. Open the extracted `SignWorld-main` folder in VS Code.
3. Open a terminal in that folder and install workspace dependencies with `pnpm install` (the project uses pnpm workspaces).
4. Move to the app folder: `cd artifacts/sign-world`
5. Start the development server: `pnpm dev`
6. Open the local URL printed by Vite (usually `http://localhost:5173`).

## What changed

- New responsive navigation with links to all learning areas.
- Child-friendly student dashboard using the existing cream, royal-blue, yellow and pink identity.
- Activity cards for alphabet, signs, writing, word cards, reading and games.
- Reading Corner with two short illustrated text stories and comprehension checks.
- Play & Learn picture-to-word matching game.
- My Progress page with browser-local activity counts and milestones.
- Existing Learn A–Z, tracing, flashcards and quiz pages/data remain in place.

## Notes

- Reading, game and progress additions are frontend prototype features. Progress is stored in the browser's `localStorage`; it is not yet linked to a user account or database.
- The existing ISL dataset is retained as supplied. Some letters do not have a sign image/video in that dataset; the UI should not be interpreted as a complete ISL dictionary.
- No backend or database configuration was changed.
