# CKA Quest — Requirements Questionnaire

> Working name: **CKA Quest** (can be changed, see Q1.1).
> Answer inline under each question (replace `Answer:`), or reply in chat with the question IDs.
> Each question has a **Suggested** default. If you're fine with it, just write "ok".
> Nothing gets built until these are settled.

---

## 1. Basics & audience

**Q1.1 — Project name.** Keep "CKA Quest" or use something else?
- Suggested: `CKA Quest`
- Answer:

**Q1.2 — Who is the player?** Just you, your friends/team, or the public?
- Suggested: anyone preparing for the CKA, from beginner to near exam-ready.
- Answer:

**Q1.3 — What level do players start at?** Do they already know basic Kubernetes, or should the game teach from zero?
- Suggested: they know what a Pod, Deployment and Service are; the game drills recall and exam speed.
- Answer:

**Q1.4 — Language.** English only, or other languages too (e.g. Sinhala)?
- Suggested: English only, but write the code so translations can be added later.
- Answer:

---

## 2. Learning content (most important section)

**Q2.1 — Kubernetes version and curriculum.** Which version should the content target?
- Suggested: the current CKA curriculum and Kubernetes version (v1.34/v1.35 at the time of writing). We'll confirm against the official curriculum before writing content.
- Answer:

**Q2.2 — Domains.** Cover all CKA domains and weight content by exam weight?
| Domain | Exam weight |
|---|---|
| Troubleshooting | 30% |
| Cluster Architecture, Installation & Configuration | 25% |
| Services & Networking | 20% |
| Workloads & Scheduling | 15% |
| Storage | 10% |
- Suggested: yes, all five domains, with question counts roughly matching the weights.
- Answer:

**Q2.3 — What counts as "memorizable stuff"?** Tick all you want included:
- [ ] `kubectl` imperative commands (`create`, `run`, `expose`, `set image`, `rollout`, `scale`, `label`, `taint` …)
- [ ] Useful flags (`--dry-run=client -o yaml`, `--force --grace-period=0`, `-l`, `--sort-by`, `-o jsonpath` …)
- [ ] Resource short names (`po`, `deploy`, `svc`, `pv`, `pvc`, `cm`, `sa`, `netpol` …)
- [ ] `apiVersion` / `kind` pairs and important YAML field paths
- [ ] Important file paths (`/etc/kubernetes/manifests`, `/etc/kubernetes/pki`, `/var/lib/etcd`, `/var/lib/kubelet/config.yaml`, kubeconfig …)
- [ ] Default ports (6443, 2379/2380, 10250, 10257, 10259, NodePort range 30000–32767)
- [ ] etcd backup/restore (`etcdctl snapshot save/restore` + cert flags)
- [ ] `kubeadm` workflows (init, join, token create, cluster upgrade step order)
- [ ] RBAC (Role/ClusterRole/Bindings, `kubectl auth can-i`)
- [ ] Networking (Services, Ingress, Gateway API, NetworkPolicy, CoreDNS, DNS name formats)
- [ ] Storage (PV/PVC/StorageClass, access modes, reclaim policies)
- [ ] Scheduling (taints/tolerations, affinity, nodeSelector, resource requests/limits)
- [ ] Troubleshooting (`systemctl`/`journalctl` for kubelet, `crictl`, reading events/logs)
- [ ] Helm and Kustomize basics (now in the curriculum)
- [ ] CRDs / operators basics
- [ ] Exam-environment tips (aliases, `kubectl explain`, docs bookmarks, context switching)
- Suggested: all of them.
- Answer:

**Q2.4 — Who writes the questions?**
- Suggested: I draft the full question bank (aiming for ~300+ items for the MVP), each with an explanation and a docs link; you review it. Content is stored as plain JSON/YAML files so it's easy to edit and extend.
- Answer:

**Q2.5 — Explanations.** After each answer, show a short explanation and a link to the official kubernetes.io docs page?
- Suggested: yes.
- Answer:

---

## 3. Game design

**Q3.1 — Theme / genre.** Which feel do you want? (All are original concepts, not clones.)
- **A. Cluster RPG:** you're an on-call engineer. Walk across a map of "regions" (one per domain) and fight incident "bosses" by answering correctly.
- **B. Terminal roguelike:** a fake terminal. Each run is a chain of broken-cluster "floors"; wrong answers cost HP, and you collect power-ups (hints, time freeze).
- **C. Arcade/speed:** fast rounds like typing commands against a timer, falling-blocks style, chasing combos and high scores.
- **D. Mix:** an RPG-style map as the hub, with different mini-game types inside each level.
- Suggested: **D**. A map gives long-term motivation, and varied mini-games keep it fun.
- Answer:

**Q3.2 — Question/mini-game formats.** Which do you want?
- [ ] Multiple choice
- [ ] **Type the command** in a fake terminal (closest to the real exam)
- [ ] Fill in the blank in YAML
- [ ] Put the steps in order (e.g. kubeadm upgrade, etcd restore)
- [ ] Match pairs (short name ↔ resource, port ↔ component)
- [ ] Spot the bug (broken YAML or command)
- [ ] Flashcards (pure memorization mode)
- Suggested: all of them. For the MVP: multiple choice, type-the-command, fill-the-YAML, ordering and flashcards.
- Answer:

**Q3.3 — Checking typed commands.** How strict should it be?
- Suggested: normalize the input (whitespace, flag order, `-n` vs `--namespace`, accepted aliases like `k`), and allow several correct answers per question. No real cluster or command execution.
- Answer:

**Q3.4 — Game modes.** Which ones?
- [ ] **Story/Campaign:** progress through domains and levels
- [ ] **Practice:** pick a domain/topic, no pressure
- [ ] **Daily challenge:** a short set each day, with streaks
- [ ] **Exam simulation:** timed, mixed questions with a score report per domain at the end
- [ ] **Weak-spot review:** spaced repetition on items you got wrong
- Suggested: all five. Campaign, practice and review in the MVP; daily challenge and exam sim next.
- Answer:

**Q3.5 — Progression and rewards.** XP, levels, ranks (e.g. "Pod" → "Node" → "Control Plane"), badges, streaks, unlockables?
- Suggested: yes to XP, ranks, badges and streaks. Keep it light, with no grind.
- Answer:

**Q3.6 — Failure mechanics.** Lives/HP and timers, or relaxed?
- Suggested: HP and timers only in arcade/boss/exam modes. Practice stays relaxed.
- Answer:

**Q3.7 — Hints.** Allowed? Do they cost anything?
- Suggested: yes, they cost a little XP or a hint token.
- Answer:

**Q3.8 — Session length.** How long should a typical play session be?
- Suggested: a level takes 3–5 minutes; an exam sim mirrors the real 2 hours, with a shorter 30-minute option.
- Answer:

**Q3.9 — Knowledge check / dashboard.** A stats page showing mastery % per domain/topic, accuracy over time, and weakest topics?
- Suggested: yes. This is the "check my knowledge" part.
- Answer:

---

## 4. Look & feel

**Q4.1 — Visual style.**
- A. Terminal / hacker (monospace, green-on-black, CRT glow)
- B. Pixel art retro
- C. Clean modern cartoon (flat illustrations, Kubernetes-blue palette)
- D. Dark modern "space/ocean" (fits the helm/ship nautical theme of K8s), with terminal panels for command questions
- Suggested: **D**.
- Answer:

**Q4.2 — Dark/light mode.**
- Suggested: dark by default, with a light toggle.
- Answer:

**Q4.3 — Devices.** Desktop only, or mobile too?
- Suggested: desktop first (typing commands), but fully playable on mobile (formats that need less typing are offered there).
- Answer:

**Q4.4 — Sound.** Sound effects and/or music?
- Suggested: subtle SFX, music off by default, mute toggle.
- Answer:

**Q4.5 — Animations.** How flashy?
- Suggested: moderate (transitions, hit/level-up effects), respecting "reduce motion".
- Answer:

**Q4.6 — Accessibility.** Keyboard-only play, screen-reader labels, color-blind-safe colors?
- Suggested: yes to all.
- Answer:

**Q4.7 — Any reference games/apps whose *feel* you like?** (for inspiration only; we won't copy them)
- Answer:

---

## 5. Technical

**Q5.1 — Frontend stack.**
- Suggested: **React + TypeScript + Vite**, Tailwind CSS, Zustand for state, Framer Motion for animation. (Alternatives: Svelte/SvelteKit, Vue, vanilla TS.)
- Answer:

**Q5.2 — Backend?** Purely client-side, or a backend for accounts and leaderboards?
- Suggested: no backend. Progress is saved in the browser (localStorage/IndexedDB), with export/import of progress as a JSON file.
- Answer:

**Q5.3 — Offline / installable (PWA)?**
- Suggested: yes, installable and fully playable offline.
- Answer:

**Q5.4 — Hosting target.**
- Suggested: GitHub Pages (free, fits your repo), with a Dockerfile/nginx as an option for self-hosting.
- Answer:

**Q5.5 — Testing and quality.**
- Suggested: Vitest for logic (answer matching, scoring, spaced repetition), Playwright for a few end-to-end flows, ESLint + Prettier, and CI on GitHub Actions (lint + test + build + deploy).
- Answer:

**Q5.6 — Code comments.** How detailed?
- Suggested: a doc comment on every module, component and exported function, plus inline comments explaining *why* for any non-obvious logic. No noise comments.
- Answer:

**Q5.7 — Content validation.** Should a script check the question bank (schema, no duplicates, every item has an explanation and docs link)?
- Suggested: yes, run in CI.
- Answer:

---

## 6. Process & repo

**Q6.1 — MVP scope.** What must the first playable version have?
- Suggested: map hub with 5 domains, about 3 levels each, the 5 MVP formats, practice + review modes, XP/ranks, stats page, local save, and ~300 questions.
- Answer:

**Q6.2 — Milestones.** Build in small reviewable milestones (e.g. skeleton → engine → content → polish)?
- Suggested: yes, and I check in with you after each one.
- Answer:

**Q6.3 — Git workflow.** Commit straight to `main` while working locally, or use feature branches?
- Suggested: `main` + feature branches, Conventional Commits (`feat:`, `fix:` …).
- Answer:

**Q6.4 — Remote.** You'll give the repo link later. Should it be public or private, and should I push to just that one remote?
- Answer:

**Q6.5 — License.**
- Suggested: MIT (code). Question content is written from scratch, not copied from paid courses or exam dumps.
- Answer:

**Q6.6 — Anything else?** Must-haves, dislikes, ideas.
- Answer:
