# Inspect an active beam crossing

Number: 19
Phase: Done

## Outcome

Let the player inspect a crossing to see the elemental reaction on that tile.

![Board sketch showing two beams meeting at a tile marked Plasma.](images/inspect-crossings.png)

## Decisions

- Keep reaction details available from the active intersection on the board.

- Use the crystal inspector layout for reactions, including shared stat typography, spacing and the two elemental gems. Display the damage units and timing for the selected reaction.

## Verification

Historical completion confirmed from commit `1ac8459` and the crossing inspection handler in `src/main.js`.

Checked the six reaction readouts in the playable HUD and the Magma panel at desktop and phone sizes. [Magma inspector](../docs/art/moonwell/reaction-inspector.png).

Compared the Steam Burst and crystal headings in Chromium at 1100 × 740 and 390 × 740. The heading offsets and heading/body fonts matched at both sizes. Reaction rows describe damage, control or armor removal and the relevant timing. The production build passed.
