# Map artwork

The map screen is two paintings, one on top of the other:

- `sea-backdrop.webp`: a night sea seen from above (2400×1350, 16:9). It
  covers the whole map screen, cropping a little at the edges on screens of
  other shapes.
- `sea-chart.webp`: the chart on top of it, a torn-edged night sea with a
  glowing swirl for each region, in its region colour, and lamp-lit stepping
  stones for the route between them. It is a 2000×1208 transparent WebP (the
  same 1.656 : 1 shape as the map's stage) and is scaled to fit inside the
  sea, centred.

The island positions in `src/features/map/WorldMap.tsx` (LAYOUT) are tuned to
the chart's swirls, so a new chart with a different layout needs those
positions updated too.
