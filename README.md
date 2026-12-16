# Kubeward

_Keep the cluster alive._

A single-page browser game for learning and self-testing the memorizable parts of the
Certified Kubernetes Administrator (CKA) exam: commands, flags, paths, ports, YAML fields
and procedures.

**Status:** M5 (content) of 6. See the [design spec](docs/DESIGN.md) and the
[requirements answers](docs/REQUIREMENTS_QUESTIONS.md).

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
└─ styles/     Tailwind entry and theme tokens (dark/light)
```

## License

[MIT](LICENSE)
