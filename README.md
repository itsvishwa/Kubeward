<div align="center">

# KUBEWARD

**Win the island back. Pass the CKA.**

A story-driven browser game for learning and self-testing the knowledge the
Certified Kubernetes Administrator (CKA) exam expects you to know by heart.

**[Play it now at kubeward.vercel.app](https://kubeward.vercel.app/)**

[![CI](https://github.com/itsvishwa/Kubeward/actions/workflows/ci.yml/badge.svg)](https://github.com/itsvishwa/Kubeward/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-f5b83d.svg)](LICENSE)
![React 19](https://img.shields.io/badge/React-19-38d9f5.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-6-38d9f5.svg)

![The Kubeward world map: five Sri Lankan regions on a dark night sea, joined by lamp-lit stepping stones](docs/images/map.webp)

</div>

## About

Most of the CKA is hands-on, but a large part of passing it is recall: the
right command, flag, file path, port or YAML field, under time pressure.
Kubeward turns that recall into a game you can play in short sessions.

Kubeward is an island cluster inspired by Sri Lanka. Five sea monsters have
taken over its five great places, and each place is one domain of the CKA
exam. You are the new Warden. With Nova, your navigator, you sail around the
island and win each region back by answering questions. Once all five are
free, you are ready for the final battle: the real exam.

## Features

### A campaign shaped like the exam

| #   | Region                   | CKA domain                                         | Exam weight | Questions |
| --- | ------------------------ | -------------------------------------------------- | ----------- | --------- |
| 1   | Sigiriya Control Rock    | Cluster Architecture, Installation & Configuration | 25%         | 75        |
| 2   | ReplicaSet Tea Terraces  | Workloads & Scheduling                             | 15%         | 45        |
| 3   | Galle Ingress Fort       | Services & Networking                              | 20%         | 60        |
| 4   | Anuradhapura Volume Wewa | Storage                                            | 10%         | 30        |
| 5   | Trinco CrashLoop Canyon  | Troubleshooting                                    | 30%         | 90        |

- **300 questions**, weighted like the exam, each with an explanation and a
  link to the official documentation.
- **Three stages per region:** Scout, Raid and a timed **Boss battle** with
  three hearts. Score 70% to open the next stage.
- **Five boss monsters**, from the etcd Leviathan to the CrashLoop Behemoth.
  Each one waits in its region's briefing, shows only as a silhouette until
  you reach it, turns to stone once beaten, and flinches beside its health bar
  with every hit you land.
- **One region at a time:** beating a region's boss opens the next one along
  the sea route, ending in Troubleshooting, which builds on everything else.

![A mission briefing: the region's story, its boss monster, exam weight, mastery and its three stages](docs/images/briefing.webp)

### Four question formats

- **Multiple choice**
- **Typed commands**, checked the way the tools read them: `k` for `kubectl`,
  short or long flags in any order, resource short names (`po`, `deploy/web`)
  and more. A wrong answer shows exactly what was missing or extra, compared
  with the closest accepted answer.
- **YAML blanks** inside real manifests
- **Ordering** the steps of a procedure, such as an etcd restore or a cluster
  upgrade

Every answer is checked by the game, never self-rated, so your mastery and
exam readiness reflect what you can really recall.

**Hints** are there when you're stuck (press `H`), but each one costs 25% of
the question's XP and resets your combo. The feedback shows exactly what the
hints cost. In a boss battle your first two hints are free.

### Learning that sticks

- **Spaced repetition:** questions you miss come back just before you would
  forget them (a Leitner system with six boxes, from same day to 16 days).
- **Practice** any region, topic or format, at any time.
- **Stats:** an exam-readiness score weighted like the real exam, mastery per
  region and topic, 30 days of activity, and your most-missed questions.

### Rewards

- **Ranks** from Pod Cadet to Replica Ranger, Deploy Captain, Node Sentinel,
  Control Marshal and Cluster Warden, each with its own painted shield.
- **16 badges** for great moments, such as beating a boss without hints or
  keeping a daily streak.
- Sound effects and optional ambient music, all generated in code.

### Accounts and the leaderboard

- **Play as a guest** with no sign-up: progress stays in your browser, and you
  can export or import it from the Profile page.
- **Or create an account** with a username and password to save your progress
  to the cloud and pick it up in any browser. Signing in merges your guest
  progress into the account, keeping the best of both.
- **Leaderboard:** players ranked by XP, with each one's rank shield.
- Passwords are hashed with scrypt and never stored or logged. Sessions use a
  random token in an HttpOnly cookie, and the database keeps only its hash.

### Built for focus

- Made for laptops and desktops (1024px and wider), playable entirely by
  keyboard, and checked for accessibility (WCAG AA contrast and an automated
  audit of every screen).

## Getting started

**Requirements:** Node.js 22 or later (CI uses the version in `.nvmrc`).

```sh
git clone https://github.com/itsvishwa/Kubeward.git
cd Kubeward
npm install
npm run dev
```

Then open the address Vite prints (by default http://localhost:5173).

The game runs without any setup as a guest. To try accounts and the
leaderboard locally, copy `.env.example` to `.env.local` (which git ignores)
and fill in `MONGODB_URI` with a MongoDB connection string. The dev server
serves the account API itself, so no separate backend is needed.

## Scripts

| Command                               | What it does                                                |
| ------------------------------------- | ----------------------------------------------------------- |
| `npm run dev`                         | Start the dev server with hot reload                        |
| `npm run build`                       | Type-check and build to `dist/`                             |
| `npm run preview`                     | Serve the production build locally                          |
| `npm test`                            | Run the unit tests once (Vitest)                            |
| `npm run test:watch`                  | Run the unit tests in watch mode                            |
| `npm run lint`                        | Lint with ESLint                                            |
| `npm run typecheck`                   | Type-check with TypeScript                                  |
| `npm run format`                      | Format everything with Prettier                             |
| `npm run validate:content`            | Validate every question in the bank                         |
| `npm run try:command -- <id> "<cmd>"` | Check a typed command against a question, as the game would |
| `npm run check:links`                 | Check that every docs link still opens (needs network)      |

## Tech stack

| Area     | Choice                                                         |
| -------- | -------------------------------------------------------------- |
| UI       | React 19, React Router, Motion                                 |
| Language | TypeScript (strict)                                            |
| Build    | Vite                                                           |
| Styling  | Tailwind CSS v4, with design tokens in `src/styles/index.css`  |
| State    | Zustand, with progress behind a swappable `ProgressRepository` |
| Backend  | Vercel Functions (`api/`) and MongoDB Atlas, for accounts      |
| Testing  | Vitest, plus palette checks for contrast and colour blindness  |
| Quality  | ESLint, Prettier, GitHub Actions CI                            |
| Hosting  | Vercel                                                         |

## Project structure

```
src/
├─ app/        routes and the app shell (top bar, page transitions)
├─ features/   one folder per screen: map, level (runner, HUD, results),
│              questions (one view per format), practice (and review),
│              stats, account (sign-in and leaderboard), profile, welcome
│              guide, nova (the guide character)
├─ engine/     pure game logic: command checker, grading, scoring, spaced
│              repetition, mastery, ranks, badges, streaks
├─ content/    regions, the question schema and validator, and the question
│              bank (bank/*.json)
├─ store/      Zustand stores: settings, and progress
├─ lib/        small helpers: generated audio, shuffling, a pausable timer
├─ ui/         shared components and icons
├─ assets/     artwork: islands, map, plaques, boss monsters, badges, rank
│              shields, Nova
└─ styles/     Tailwind entry and theme tokens
api/           Vercel Functions: sign-up, sign-in, sign-out, cloud save,
               leaderboard
server/        the account API's handlers, password and session code, and
               the MongoDB store
scripts/       content validator, command tester, link checker, asset tests
docs/          design spec, story guide, requirements
```

## Adding or editing questions

Questions live in `src/content/bank/`, one JSON file per exam domain. Every
question links to an official documentation page and explains its answer.

1. Add or edit a question in the right file.
2. Run `npm run validate:content`. It checks IDs, answers, YAML blanks,
   command syntax and docs links.
3. For a typed-command question, try likely answers with
   `npm run try:command -- <id> "<command>"` to make sure correct variants
   are accepted.

All player-facing text follows the story and word list in
[`docs/STORY.md`](docs/STORY.md), in simple English.

## Deployment

The game is set up for Vercel: a static site plus a few serverless functions
for accounts.

1. In Vercel, choose **Add New → Project** and import this repository.
2. Keep the detected settings (framework Vite, build command
   `npm run build`, output `dist`). `vercel.json` already sends every page to
   `index.html` and caches the hashed files in `/assets` for a long time.
3. For accounts and the leaderboard, add `MONGODB_URI` under
   **Settings → Environment Variables**, and in MongoDB Atlas allow
   connections from anywhere (`0.0.0.0/0`), since Vercel has no fixed
   addresses. Redeploy after adding it. Without it, the game still works for
   guests.
4. Deploy. Every push to `main` then goes to production, and other branches
   get preview URLs.

## Documentation

- [Design spec](docs/DESIGN.md): game design, rules and architecture
- [Story guide](docs/STORY.md): the story, regions and the words to use
- [Requirements](docs/REQUIREMENTS_QUESTIONS.md): the original requirements

## Disclaimer

Kubeward is an independent study aid. It is not affiliated with, endorsed by
or sponsored by the Cloud Native Computing Foundation (CNCF) or The Linux
Foundation. Certified Kubernetes Administrator, CKA and Kubernetes are
trademarks of The Linux Foundation. The questions are written for practice
and are not taken from the real exam.

## License

Released under the [MIT License](LICENSE).
