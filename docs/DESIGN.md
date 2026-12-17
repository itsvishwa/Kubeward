# Kubeward — Design Spec (v1 / MVP)

> **Story:** the game is told as a story (five monsters, three stages per region, a final battle). See [STORY.md](STORY.md) for the story and the words to use; it takes precedence over older wording in this spec (Survey, Deep Dive, Boss Incident).

> Status: **Approved.** Built from the answers in
> [REQUIREMENTS_QUESTIONS.md](REQUIREMENTS_QUESTIONS.md). Nothing is built until this is approved.

## 1. Concept

**Kubeward** is a browser game for people preparing for the **CKA exam**. You are the
_warden_ of a Kubernetes cluster adrift in a dark space-ocean. You sail between five regions,
one per exam domain, and clear levels by recalling the things the exam expects you to know
by heart: commands, flags, paths, ports, YAML fields and procedures.

- **Tagline:** _Keep the cluster alive._
- **Player:** anyone preparing for the CKA who already knows the basics (Pod, Deployment, Service).
  The game drills recall and exam speed rather than teaching from zero.
- **Language:** English only.
- **Platform:** online web app (SPA) for **large screens only** (≥ 1024px wide). Smaller screens
  get a "please use a larger screen" message instead of the game (changed 2026-12-16; replaces
  the original "playable on mobile" answer to Q4.3). Not a PWA, no offline mode.

## 2. The world map (Campaign hub)

The map is the home screen. It shows only the map, sized to fit the window so the screen
never scrolls, with a slim final-battle bar under it. Clicking an island opens its mission
briefing (story, exam weight, mastery and the three stages) in a popup; the final-battle bar
opens the final battle in a popup too. Each region is one CKA domain. How many questions a region has
follows its exam weight.

Kubeward is an island cluster inspired by Sri Lanka (see `docs/STORY.md`): each region is
a famous Sri Lankan place paired with its Kubernetes topic.

| #   | Region                       | Real place                               | CKA domain                                         | Weight | MVP items |
| --- | ---------------------------- | ---------------------------------------- | -------------------------------------------------- | ------ | --------- |
| 1   | **Sigiriya Control Rock**    | Sigiriya, the Lion Rock fortress         | Cluster Architecture, Installation & Configuration | 25%    | ~75       |
| 2   | **ReplicaSet Tea Terraces**  | The tea hill country, Nuwara Eliya       | Workloads & Scheduling                             | 15%    | ~45       |
| 3   | **Galle Ingress Fort**       | Galle Fort and its lighthouse            | Services & Networking                              | 20%    | ~60       |
| 4   | **Anuradhapura Volume Wewa** | Anuradhapura's ancient reservoirs (wewa) | Storage                                            | 10%    | ~30       |
| 5   | **Trinco CrashLoop Canyon**  | The deep sea canyon off Trincomalee      | Troubleshooting                                    | 30%    | ~90       |
|     |                              |                                          |                                                    |        | **~300**  |

- Each region has **3 stages** (Scout, Raid, Boss battle). The boss battle is against the
  region's sea monster (e.g. "The etcd Leviathan") with HP, three hearts and a timer.
- Regions open **one at a time** in the order above: only Sigiriya Control Rock is open at
  the start, and beating a region's boss opens the next one. Trinco CrashLoop Canyon comes
  last, because troubleshooting builds on the rest. A region the player has already played
  in stays open, so older saves keep their access.
- Clearing a level means scoring **≥ 70%**. The level gets 1–3 stars for accuracy and speed.

## 3. Question formats (MVP)

| Format              | What the player does                                  | Example                                                       |
| ------------------- | ----------------------------------------------------- | ------------------------------------------------------------- |
| **Multiple choice** | Pick 1 of 4 (or several, if marked)                   | "Which port does the kube-scheduler serve on?"                |
| **Command**         | Type into a fake terminal                             | "Create a deployment `web` with image `nginx` and 3 replicas" |
| **YAML fill-in**    | Fill blanks in a YAML snippet                         | `tolerations: - key: … operator: ___ effect: ___`             |
| **Order the steps** | Drag or keyboard-sort steps                           | kubeadm control-plane upgrade order                           |
| **Flashcard**       | Flip, then rate yourself (Again / Hard / Good / Easy) | "Static Pod manifest directory?"                              |

Next release: **Match pairs**, **Spot the bug**.

### 3.1 Checking typed commands

There is no real cluster and nothing is executed. A typed answer goes through a **normalizer**,
and the result is compared with each accepted answer, normalized the same way:

1. Tokenize like a shell (handles quotes).
2. Expand aliases: `k` → `kubectl`, short resource names → canonical (`po` → `pods`, `deploy` → `deployments` …).
3. Treat short and long flags as equal: `-n` ≡ `--namespace`, `-o` ≡ `--output`, `-l` ≡ `--selector` …
4. Treat `--flag=value` and `--flag value` as equal.
5. Ignore flag order; keep positional argument order.
6. Drop flags that are harmless and appear in neither answer, such as `--dry-run=client -o yaml`
   when the question doesn't ask for output. Exact rules are defined per question.

Each question can list several accepted answers. A wrong answer shows the closest
accepted answer with a **diff** (missing or extra tokens highlighted).

## 4. Game modes

| Mode                | MVP? | Description                                                            |
| ------------------- | ---- | ---------------------------------------------------------------------- |
| **Campaign**        | ✅   | The map, regions, levels and bosses                                    |
| **Practice**        | ✅   | Pick domain, topic, format and count. No HP, no timer, no pressure     |
| **Review**          | ✅   | Spaced-repetition queue of items you missed or rated hard              |
| **Daily Challenge** | Next | 10 items/day, same for everyone (date-seeded), streak bonus            |
| **Exam Simulation** | Next | Timed mixed set; full (2 h) or quick (30 min); per-domain score report |

### 4.1 Failure mechanics

- **HP and timer only in Boss levels** (and Exam Sim later). In a boss, a wrong answer costs
  1 of 3 hearts, and the boss has an HP bar that correct answers deplete.
- Normal levels, Practice and Review are relaxed: no HP, and the time taken is only used for stars.

### 4.2 Hints

- Each question has 1–2 progressive hints (e.g. "starts with `kubectl create`" → "flag for replicas is…").
- Using a hint costs **25% of that question's XP**. Bosses also give 2 free **hint tokens** per run.

## 5. Progression and rewards (light, no grind)

- **XP:** 10 / 20 / 30 for difficulty 1 / 2 / 3. A combo multiplier adds +10% per consecutive
  correct answer, up to +50%. Any hint resets the combo.
- **Ranks**, titles built on Kubernetes object names:
  `Pod Cadet` (0 XP) → `Replica Ranger` (300) → `Deploy Captain` (1,000) → `Node Sentinel` (2,200)
  → `Control Marshal` (4,000) → `Cluster Warden` (6,000)
  (reachable after ~1 full pass of the content, so there's no grinding).
- **Badges** (~15 in MVP), e.g. _First Boss_, _Region Cleared ×5_, _Perfect Level_,
  _10 Combo_, _etcd Survivor_ (all etcd items mastered), _Night Shift_ (play after midnight).
- **Streak:** consecutive days with at least 1 completed level or review session.

## 6. Learning engine

- **Spaced repetition:** a simple Leitner system with boxes 0–5 for each item. Correct → up one
  box, wrong → back to box 0, correct with a hint → stays in its box (at least box 1). Flashcard
  ratings map the same way (Again / Hard / Good / Easy = 0 / stay / +1 / +2). Review intervals
  are 0, 1, 2, 4, 8 and 16 days.
- **Mastery:** topic mastery = average box / 5. Domain mastery = mean over its topics.
  Overall readiness = domain mastery weighted by exam weight.
- **Explanation after every answer:** 1–3 sentences plus a link to the relevant **kubernetes.io** page.

## 7. Knowledge dashboard ("check my knowledge")

- **Readiness score**, with the weighted mastery shown per domain.
- Mastery per **domain** (bars) and per **topic** (drill-down), each topic with a Practice link.
- **Accuracy over time** (last 30 days).
- **Weakest 10 items/topics**, each with a "Review now" button.
- Totals: items seen, mastered, time played, current streak.

## 8. Content

- **Scope:** everything ticked in Q2.3: kubectl imperative commands and flags, short names,
  apiVersion/kind, file paths, ports, etcd backup/restore, kubeadm workflows, RBAC, networking
  (Services, Ingress, Gateway API, NetworkPolicy, CoreDNS), storage, scheduling, troubleshooting
  (kubelet/systemd/journalctl, crictl), Helm, Kustomize, CRDs/operators, and exam-environment tips.
- **Target:** the current CKA curriculum and Kubernetes version, checked against the official
  curriculum and kubernetes.io before any content is written. M5 used the CNCF curriculum
  (github.com/cncf/curriculum, `CKA_Curriculum.pdf`, last updated 2026-12-10) and current
  docs for Kubernetes v1.35 and later. Facts that differ by setup name the setup (e.g. "on a
  kubeadm cluster"), and deprecated features are never right answers.
- **Authorship:** I write it from scratch. Nothing is copied from paid courses or exam dumps. You review it.
- **Format:** one JSON file per domain under `src/content/`. Each item looks like this:

```jsonc
{
  "id": "net-svc-nodeport-range", // stable, unique, used for progress tracking
  "domain": "networking",
  "topic": "services",
  "format": "mcq", // mcq | command | yaml | order | flashcard
  "difficulty": 1, // 1-3
  "prompt": "What is the default NodePort range?",
  "data": { "choices": ["30000-32767", "..."], "answer": [0] }, // shape depends on format
  "hints": ["It starts at 30000"],
  "explanation": "NodePorts are allocated from --service-node-port-range, default 30000-32767.",
  "docs": "https://kubernetes.io/docs/concepts/services-networking/service/#type-nodeport",
  "tags": ["ports"],
}
```

- **Authoring helpers:** `npm run try:command -- <id> "<input>"` checks a typed command the way
  the game does, and `npm run check:links` confirms every docs page still resolves.
- **Validation:** a `npm run validate:content` script checks every item against a **Zod**
  schema, and fails on duplicate IDs, missing explanations or docs links, and bad answer
  indexes. It runs in CI.

## 9. Look and feel

- **Style:** dark modern **space-ocean**: deep navy/indigo gradients, soft glows, constellations
  and currents on the map. Questions appear in glassy panels, and command questions in a
  realistic **terminal panel** with a monospace font and a blinking cursor.
- **Theme:** dark by default with a light toggle.
- **Motion:** moderate (page transitions, correct/wrong feedback, boss hits, level-up burst),
  turned off when the system asks for **reduced motion**.
- **Sound:** subtle SFX (correct, wrong, level-up, boss hit), generated with the Web Audio API
  so there are no licensed assets. Music is off by default, with a global mute toggle.
- **Accessibility:** fully playable by keyboard (number keys for choices, Enter to submit,
  `H` for hint, `Esc` to pause), visible focus rings, ARIA labels on all controls, and readable
  contrast. "Good as possible", not a certification target.

## 10. Technical architecture

| Concern    | Choice                                                                     |
| ---------- | -------------------------------------------------------------------------- |
| Framework  | **React + TypeScript + Vite**                                              |
| Styling    | **Tailwind CSS**                                                           |
| State      | **Zustand**, with `persist` middleware                                     |
| Animation  | **Motion** (Framer Motion)                                                 |
| Routing    | React Router                                                               |
| Validation | Zod (content schema)                                                       |
| Charts     | Small hand-built SVG components (no heavy chart library)                   |
| Tests      | **Vitest** (normalizer, scoring, Leitner, mastery, content). No Playwright |
| Quality    | ESLint + Prettier, `tsc --noEmit`                                          |
| CI         | GitHub Actions: lint → typecheck → test → validate content → build         |
| Hosting    | **Vercel** via its Git integration, SPA rewrite in `vercel.json`           |
| License    | MIT                                                                        |

### 10.1 Persistence now, backend later

- **v1:** progress is saved in the browser (**localStorage**), with _Export / Import progress_ as JSON.
- All saving goes through a `ProgressRepository` interface. v1 has a `LocalProgressRepository`,
  and v2 adds an `ApiProgressRepository` without touching game code.

### 10.2 Accounts, cloud save and leaderboard

Built on **MongoDB Atlas**, behind **Vercel Functions** in `api/` (code in `server/`). The browser
never talks to MongoDB; the connection string lives only in Vercel's environment variables
and a local, git-ignored `.env.local` (see `.env.example`).

- **Sign-in is optional.** Guests play as before, with progress in the browser.
- **Username and password** (the owner's choice over GitHub/Google sign-in). Usernames are
  3–20 letters, digits, `_` or `-`, unique ignoring case. Passwords are 8–128 characters,
  hashed with scrypt and a per-user salt. Ten failed sign-ins lock a name for 15 minutes.
- **Sessions** are random 256-bit tokens in an `HttpOnly`, `SameSite=Lax`, `Secure` cookie,
  valid for 30 days. The database keeps only their SHA-256 hash. Requests that change data
  must be JSON, which with `SameSite=Lax` blocks cross-site forgery.
- **Cloud save:** signing in uploads this browser's progress and merges it with the account's
  (`engine/merge.ts`: keeps the best of both, and merging again changes nothing). After that,
  every change is uploaded a moment later. Signing out clears the browser's copy.
- **Leaderboard:** the top 50 by XP, plus your own place. Regions freed are computed on the
  server. **Caveat:** scores still come from the player's browser, so a determined player can
  fake them; server-checked sessions are the next step.
- **Data:** `users`, `sessions` (TTL), `progress` (indexed by XP), `loginFailures` (TTL).
- **Local development:** `vite dev` serves `/api/*` with the same handlers. On WSL, set
  `MONGODB_DNS_SERVERS` if `mongodb+srv://` addresses don't resolve.

### 10.3 Folder layout

```
kubeward/
├─ src/
│  ├─ app/            # routes, layout, providers
│  ├─ features/
│  │  ├─ map/         # world map + regions
│  │  ├─ level/       # level runner, boss logic
│  │  ├─ questions/   # one component per format
│  │  ├─ practice/    # practice + review modes
│  │  ├─ stats/       # knowledge dashboard
│  │  └─ profile/     # ranks, badges, settings, export/import
│  ├─ engine/         # pure logic: normalizer, scoring, leitner, mastery (unit tested)
│  ├─ content/        # question bank JSON + Zod schema + loader
│  ├─ store/          # Zustand stores + ProgressRepository
│  ├─ audio/          # Web Audio SFX
│  └─ ui/             # shared components (Button, Panel, Terminal…)
├─ scripts/validate-content.ts
├─ docs/
└─ .github/workflows/ci.yml
```

**Code comments:** a doc comment on every module, component and exported function, plus
_why_-comments on non-obvious logic.

## 11. Milestones (I check in with you after each one)

Each milestone is built on a feature branch (`feat/…`), uses Conventional Commits, and is
merged into `main` after your OK.

| #   | Milestone           | Deliverable                                                                                                                                          |
| --- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1  | **Skeleton**        | Vite/React/TS app, Tailwind theme (dark only since the Sri Lanka update), routing, layout shell, ESLint/Prettier, Vitest, CI workflow, `vercel.json` |
| M2  | **Engine**          | Content schema + loader + validator, command normalizer, scoring, Leitner, mastery. Fully unit tested                                                |
| M3  | **Gameplay**        | The 5 question components, level runner, boss mode, hints, feedback and explanations                                                                 |
| M4  | **Meta-game**       | World map, campaign unlocks, practice + review modes, XP/ranks/badges/streaks, persistence + export/import                                           |
| M5  | **Content**         | ~300 items across the 5 domains, checked against the current curriculum and docs. Your review                                                        |
| M6  | **Polish and ship** | Knowledge dashboard, SFX, animations, accessibility pass, Vercel deploy                                                                              |

To give you something playable early, M3 ships with ~20 sample items.

## 12. Out of scope for v1

Server-checked scores for the leaderboard; daily challenge and exam simulation (next);
match-pairs and spot-the-bug formats (next); translations; offline/PWA; a real cluster or
command execution.

## 13. Remaining small decisions (defaults apply unless you say otherwise)

- **Q4.7 reference games:** none given. I'll design the feel from scratch.
- **Q6.4 remote:** **public** GitHub repo; push to that one remote when you share the link.
- **Exact names** of regions, bosses, ranks and badges above are proposals. Change any you like.
