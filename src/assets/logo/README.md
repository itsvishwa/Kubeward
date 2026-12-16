# Logo artwork

`wordmark-dark.webp` is the KUBEWARD wordmark: light letters with a glow, for
the game's dark theme. It is a transparent WebP, 96px tall.

It was made from a JPEG on a solid black background by removing the
background colour from each pixel, so the glow keeps its soft edge. To replace
it, keep the same name; `src/ui/Logo.tsx` holds its aspect ratio
(`WORDMARK_RATIO`), so update that too if the new artwork has a different
shape. (A light-theme version was dropped when the game went dark-only.)
