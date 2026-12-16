# Logo artwork

The KUBEWARD wordmark in two versions, both transparent WebP, 96px tall:

- `wordmark-dark.webp`: light letters, for the dark theme.
- `wordmark-light.webp`: dark letters, for the light theme.

They were made from JPEGs on solid black and white backgrounds by removing
the background colour from each pixel, so the glow keeps its soft edge. To
replace them, keep the same names; `src/ui/Logo.tsx` holds their aspect ratio
(`WORDMARK_RATIO`), so update that too if the new artwork has a different shape.
