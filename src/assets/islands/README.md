# Island artwork

Drop one image per region here, named by region id:

| File                   | Region                   | Landmark                         |
| ---------------------- | ------------------------ | -------------------------------- |
| `architecture.webp`    | Sigiriya Control Rock    | Sigiriya, the Lion Rock          |
| `workloads.webp`       | ReplicaSet Tea Terraces  | Tea terraces of the hill country |
| `networking.webp`      | Galle Ingress Fort       | Galle Fort and its lighthouse    |
| `storage.webp`         | Anuradhapura Volume Wewa | Anuradhapura's ancient reservoir |
| `troubleshooting.webp` | Trinco CrashLoop Canyon  | The sea canyon off Trincomalee   |

`.webp` or `.png`, transparent background, about 800×600, the island centred with a
little empty space around it. The map picks the files up automatically at build time
(`src/features/map/islandArt.ts`); a region without a file shows a drawn placeholder.
