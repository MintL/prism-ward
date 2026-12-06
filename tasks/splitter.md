# Break Glass Splitters into path-following fragments

Number: 7
Phase: Planning

## Outcome

Players can see the creatures inside a shell and choose where the fragments emerge.

## Next action

Sketch a shell breaking on the road and decide how many fragments emerge, where they appear and how a player can anticipate the break.

## Decisions

- The demo spans multiple levels with progression between them.

## Proposed implementation

- [ ] Add the translucent shell and visible occupants, with a silhouette distinct from Clay and Stone.
- [ ] On shell break spawn fragments at valid positions along the remaining route. Account for them in wave completion, leaks and saves.
- [ ] Exercise a shell break near a Fire and Earth crossing, including a pool left behind after rotation.

## Verification

Break a shell on the straight and at the bend. Check fragments stay on the road, take Magma damage and finish or leak exactly once.
