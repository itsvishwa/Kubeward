# The Kubeward story

All game text follows this story. Keep it in **simple English**: short
sentences and everyday words, so anyone can follow it, including players whose
first language isn't English.

## The story

Kubeward is an island cluster, shaped like an ancient island kingdom in a night
sea. It is inspired by Sri Lanka. For a long time the island ran smoothly.
Then five sea monsters rose from the deep and took over its five great places:
the Lion Rock, the tea hills, the sea fort, the ancient reservoirs and the deep
canyon. Things started breaking everywhere.

**You are the new Warden.** Your job is to win the island back, one region at a
time. **Tharu**, your first mate and navigator, guides you. Her name is
Sinhala for "star". She is brave, clever, warm and a little cheeky. She tells
the story in the welcome guide on your first visit, and greets you the first
time with "Ayubowan!", which means "may you live long". Tharu guides you from
Sigiriya, the seat of control, around the island to the deep canyon of Trinco.

Each region is a famous Sri Lankan place and one part of the CKA exam, and each
is held by a sea monster:

| Region                   | Real place                               | CKA domain                                         | Held by                | What went wrong                                                     |
| ------------------------ | ---------------------------------------- | -------------------------------------------------- | ---------------------- | ------------------------------------------------------------------- |
| Sigiriya Control Rock    | Sigiriya, the Lion Rock fortress         | Cluster Architecture, Installation & Configuration | The etcd Leviathan     | It coils around the rock and eats the cluster's memory (etcd).      |
| ReplicaSet Tea Terraces  | The tea hill country, Nuwara Eliya       | Workloads & Scheduling                             | The Evicted Hydra      | It tears pods out of their rows and throws them off their nodes.    |
| Galle Ingress Fort       | Galle Fort and its lighthouse            | Services & Networking                              | The DNS Siren          | Her song leads ships, meaning the cluster's traffic, the wrong way. |
| Anuradhapura Volume Wewa | Anuradhapura's ancient reservoirs (wewa) | Storage                                            | The Unbound Kraken     | It broke the sluice gates, so claims no longer reach their volumes. |
| Trinco CrashLoop Canyon  | The deep sea canyon off Trincomalee      | Troubleshooting                                    | The CrashLoop Behemoth | It keeps everything crashing in an endless loop.                    |

## Cultural care

Sigiriya and Anuradhapura are real heritage sites, and Anuradhapura is sacred.
In the story, the monsters attack the island: the rock, the hills, the fort's
waters, the reservoirs' gates and the canyon. They never attack temples, and
no religious figures or practices appear in the game. Keep the tone respectful
and proud of these places.

## One region at a time

You free the regions **one by one**, sailing around the island in the order of
the table above. At the start only Sigiriya Control Rock is open. Beating a
region's monster frees it and opens the next region; the others stay locked.
Trinco CrashLoop Canyon comes last, because troubleshooting needs everything
else.

A region the player has already played in stays open, so saves from before
this rule keep their access.

## How you attack a region

You attack in three stages. Every right answer is a hit on the monster.

1. **Scout:** easier questions to learn the basics.
2. **Raid:** harder questions.
3. **Boss battle:** you fight the monster, with three hearts and a timer.

Score 70% to open the next stage. Beat the monster and the region is
**freed**.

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
| island, island cluster           | world, kingdom (on its own)     |
| Tharu, first mate and navigator  | Nova                            |

Code names stay as they are (`level`, `LevelNumber`, region IDs, save keys),
so saved progress keeps working; only the words players see follow this story.
