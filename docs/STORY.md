# The Kubeward story

All game text follows this story. Keep it in **simple English**: short
sentences and everyday words, so anyone can follow it, including players whose
first language isn't English.

## The story

Kubeward is a cluster, a world of five regions floating in a night sea. It used
to run smoothly. Then five monsters took over the five regions, and things
started breaking everywhere.

**You are the new Warden.** Your job is to take the cluster back, one region at
a time. **Nova**, your first mate, guides you. Nova tells the story in the
welcome guide on your first visit.

Each region is one part of the CKA exam, and each is held by a monster:

| Region                | CKA domain                                         | Held by                | What went wrong                        |
| --------------------- | -------------------------------------------------- | ---------------------- | -------------------------------------- |
| Control Plane Citadel | Cluster Architecture, Installation & Configuration | The etcd Leviathan     | It is eating the cluster's memory.     |
| Scheduler Shoals      | Workloads & Scheduling                             | The Evicted Hydra      | It throws pods off their nodes.        |
| Network Straits       | Services & Networking                              | The DNS Siren          | It sends traffic the wrong way.        |
| Volume Depths         | Storage                                            | The Unbound Kraken     | It broke the claims that hold volumes. |
| Crashloop Abyss       | Troubleshooting                                    | The CrashLoop Behemoth | It keeps everything crashing.          |

## One region at a time

You free the regions **one by one**, in the order of the sea route on the map
(the table above). At the start only Control Plane Citadel is open. Beating a
region's boss frees it and opens the next region; the others stay locked.
Crashloop Abyss comes last, because troubleshooting needs everything else.

A region the player has already played in stays open, so saves from before
this rule keep their access.

## How you attack a region

You attack in three stages. Every right answer is a hit on the monster.

1. **Scout:** easier questions to learn the basics.
2. **Raid:** harder questions.
3. **Boss battle:** you fight the monster, with three hearts and a timer.

Score 70% to open the next stage. Beat the boss and the region is **freed**.

Every win gives you **XP**, and XP raises your **rank**, from a tiny Pod to a
Cluster Warden. **Badges** mark great moments. **Review** brings back the
questions you missed, just before you would forget them.

## The final battle

When all five regions are free, the **final battle** opens: the real CKA exam.
The game only says "book your exam" once your exam readiness is at least 80%,
because freeing the regions shows you have seen everything, while readiness
shows how much you remember.

## Words to use

| Say                              | Not                             |
| -------------------------------- | ------------------------------- |
| attack a region                  | play a level                    |
| stage (Scout, Raid, Boss battle) | level, Survey, Deep Dive        |
| freed                            | completed, 100%                 |
| monster, boss                    | incident (except in boss names) |
| final battle                     | final exam mode                 |

Code names stay as they are (`level`, `LevelNumber`, save keys), so saved
progress keeps working; only the words players see follow this story.
