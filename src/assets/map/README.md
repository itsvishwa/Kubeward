# Map artwork

`sea-backdrop.webp` is the map screen: a painted night sea seen from above,
with a misty chart in the middle and a glow in each region's colour where that
region's island stands. It is 2400×1350 (16:9), the same shape as the map's
stage, and it covers the whole map screen (a little sea is cropped at the
edges on screens of other shapes).

The island positions in `src/features/map/WorldMap.tsx` (LAYOUT) were
measured from the centres of the painted glows, so a new painting with a
different layout needs those positions updated too.
