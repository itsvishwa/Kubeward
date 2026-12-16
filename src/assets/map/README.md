# Map artwork

`sea-chart.webp` is the painted chart behind the map: a torn-edged night sea
with a glowing swirl for each region, in its region colour, and lamp-lit
stepping stones for the route between them. It is a 2000×1208 transparent
WebP (the same 1.656 : 1 shape as the map's stage). The island positions in
`src/features/map/WorldMap.tsx` (LAYOUT) are tuned to this painting, so a new
painting with a different layout needs those positions updated too.
