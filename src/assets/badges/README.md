# Badge artwork

One medal per badge, named by badge id (see `src/engine/badges.ts`), e.g.
`first-steps.webp`, `etcd-survivor.webp`. Transparent WebP, 256×256, the medal centred.
`src/ui/BadgeMedal.tsx` picks the files up at build time; locked badges are shown
greyed out from the same image, so no separate locked artwork is needed.
`scripts/badge-art.test.ts` fails if a badge has no artwork.
