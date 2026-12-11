# Inspect an active beam crossing

Number: 19
Phase: Done

## Outcome

Let the player inspect a crossing to see the elemental reaction on that tile.

![Board sketch showing two beams meeting at a tile marked Plasma.](images/inspect-crossings.png)

## Decisions

- Keep reaction details available from the active intersection on the board.

- Use the crystal inspector layout for reactions, for title typography, spacing and portrait scale. Display the damage units and timing for the selected reaction.

- Give each reaction its own fused cut, using both ingredient colors. Use the same cut for the desktop socket portrait and compact HUD icon.

- Use card-style effect text with inline values for reactions. Keep Attack and Rate of fire meters on crystals.

## Verification

Historical completion confirmed from commit `1ac8459` and the crossing inspection handler in `src/main.js`.

Checked the six reaction readouts in the playable HUD and the Magma panel at desktop and phone sizes. [Magma inspector](../docs/art/moonwell/reaction-inspector.png).

Compared the Steam Burst and crystal headings in Chromium at 1100 × 740 and 390 × 740. The heading offsets and heading/body fonts matched at both sizes. Reaction rows describe damage, control or armor removal and the relevant timing. The production build passed.

Reviewed all six fused portraits and checked Steam Burst at desktop and phone sizes in Chromium. The desktop socket art matches the crystal portrait dimensions, the compact gem matches the crystal icon size, and crystal inspectors retain both meters.
