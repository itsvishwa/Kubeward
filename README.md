# Kubeward

_Keep the cluster alive._

A single-page browser game for learning and self-testing the memorizable parts of the
Certified Kubernetes Administrator (CKA) exam: commands, flags, paths, ports, YAML fields
and procedures.

**Status:** v1 complete (all 6 milestones). See the [design spec](docs/DESIGN.md) and the
[requirements answers](docs/REQUIREMENTS_QUESTIONS.md).

## What's inside

- **Campaign:** five regions weighted like the exam, three levels each, ending in a timed
  boss fight with hearts.
- **300 questions** in five formats: multiple choice, typed commands (checked the way
  kubectl reads them, so `k get po -n dev` counts), YAML blanks, ordering steps and
  flashcards. Every answer explains why and links to the official docs.
- **Practice** any region, topic or format; **Review** what spaced repetition says is due.
- **Stats:** exam readiness, mastery per region and topic, 30-day activity, and your
  weakest questions.
- Ranks, badges, streaks, generated sound effects and optional ambient music.
- Progress stays in your browser; export and import it from the Profile page.
- Built for large screens (1024px and wider), playable entirely by keyboard.

## Getting started

Requires Node.js 22+ (CI uses the version in `.nvmrc`).

```sh
npm install
npm run dev        # start the dev server at http://localhost:5173
```

## Scripts

| Command                               | What it does                                                |
| ------------------------------------- | ----------------------------------------------------------- |
| `npm run dev`                         | Dev server with hot reload                                  |
| `npm run build`                       | Type-check and build to `dist/`                             |
| `npm run preview`                     | Serve the production build locally                          |
| `npm test`                            | Run unit tests once (Vitest)                                |
| `npm run test:watch`                  | Run unit tests in watch mode                                |
| `npm run validate:content`            | Check every question in the bank                            |
| `npm run try:command -- <id> "<cmd>"` | Check a typed command against a question, as the game would |
| `npm run check:links`                 | Check that every docs link still resolves (needs network)   |
| `npm run lint`                        | ESLint                                                      |
| `npm run typecheck`                   | TypeScript, no output                                       |
| `npm run format`                      | Format everything with Prettier                             |

CI (`.github/workflows/ci.yml`) runs lint, format check, typecheck, content validation, tests and build on every
push to `main` and on every pull request. Vercel deploys through its Git integration.

## Deploying

The app is a static build (`dist/`) and is set up for Vercel through its Git integration:

1. In Vercel, choose **Add New → Project** and import the GitHub repository.
2. Keep the detected settings (framework Vite, build `npm run build`, output `dist`).
   `vercel.json` already rewrites every route to `index.html` and sets long-lived caching
   for the hashed files in `/assets`.
3. Deploy. Every push to `main` then deploys to production, and other branches get preview
   URLs.

## Project layout

```
src/
├─ app/        routes and the app shell (header, nav, page transitions)
├─ features/   one folder per screen: map, level (runner, HUD, feedback,
│              results), questions (one view per format), practice, stats, profile
├─ engine/     pure game logic: command checker, grading, scoring, Leitner, mastery, ranks
├─ content/    regions, question schema + validator, and the question bank (bank/*.json)
├─ store/      Zustand stores: settings, and progress behind a swappable ProgressRepository
├─ lib/        small framework-free helpers
├─ ui/         shared components: Panel, Button, Logo, icons
└─ styles/     Tailwind entry and theme tokens (dark theme)
```

## License

[MIT](LICENSE)
