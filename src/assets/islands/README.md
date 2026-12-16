# Island artwork

Drop one image per region here, named by region id:

| File                   | Region                |
| ---------------------- | --------------------- |
| `architecture.webp`    | Control Plane Citadel |
| `workloads.webp`       | Scheduler Shoals      |
| `networking.webp`      | Network Straits       |
| `storage.webp`         | Volume Depths         |
| `troubleshooting.webp` | Crashloop Abyss       |

`.webp` or `.png`, transparent background, about 800×600, the island centred with a
little empty space around it. The map picks the files up automatically at build time
(`src/features/map/islandArt.ts`); a region without a file shows a drawn placeholder.
