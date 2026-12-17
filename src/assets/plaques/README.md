# Region nameplates

One painted plaque per region, with the region's name lettered on it, named
by region id (`architecture.webp`, `workloads.webp`, `networking.webp`,
`storage.webp`, `troubleshooting.webp`). Each is a transparent WebP, 1000px
wide. The map shows them as the region buttons (`src/features/map/WorldMap.tsx`),
with the region's status in a small pill underneath; locked regions show
their plaque in grey. A region without a plaque falls back to a drawn banner.

To change a plaque, replace its file with the same name.
