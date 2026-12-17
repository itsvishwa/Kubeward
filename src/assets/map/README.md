# Map artwork

`sea-chart.webp` is the painted chart on the map screen: a torn-edged night
sea with a glowing swirl for each region, in its region colour, and lamp-lit
stepping stones for the route between them. It is a 2000×1208 transparent
WebP (the same 1.656 : 1 shape as the map's stage), scaled to fit the screen
and centred.

The open sea around it isn't an image: it is drawn in CSS (`.map-ocean`,
`.map-aura` and `.map-vignette` in `src/styles/index.css`), so it always fills
the screen and its region glows follow the player's progress.

The island positions in `src/features/map/WorldMap.tsx` (LAYOUT) are tuned to
the chart's swirls, so a new chart with a different layout needs those
positions updated too.
