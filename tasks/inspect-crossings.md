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

- Use card-style effect text with inline values for reactions. Crystals use one permanent Damage per second meter scaled to the highest DPS across all four base crystals and all owned crystals, including unplaced ones.

## Verification

Historical completion confirmed from commit `1ac8459` and the crossing inspection handler in `src/main.js`.

Checked the six reaction readouts in the playable HUD and the Magma panel at desktop and phone sizes. [Magma inspector](../docs/art/moonwell/reaction-inspector.png).

Compared the Steam Burst and crystal headings in Chromium at 1100 × 740 and 390 × 740. The heading offsets and heading/body fonts matched at both sizes. Reaction rows describe damage, control or armor removal and the relevant timing. The production build passed.

Reviewed all six fused portraits and checked Steam Burst at desktop and phone sizes in Chromium. The desktop socket art matches the crystal portrait dimensions, the compact gem matches the crystal icon size, and crystal inspectors retain both meters.

Verified the single crystal meter in Chromium at 1100 × 740 and 390 × 740. Fire displayed 10 and Water displayed 7, with identical track widths at each viewport and a maximum of 64 for both. The reaction card had no meter.

Both inspectors now use the reaction card layout. At 1100 × 740, the title, portrait frame and effect text had identical offsets and widths. At 390 × 740, both used compact icons. Fire and Water retained the same 0–64 DPS scale. The production build passed.

Verified the cut effect line for all four cuts in Chromium across desktop and phone layouts. Each description starts with the cut name and colon in gold. Pressure shows its bonus as included in the displayed DPS.

Verified the all-element scale in Chromium. With only Ice and Water owned, their bars showed 5/10 and 7/10. An unplaced 20 DPS Earth crystal raised both maxima to 20. The build and all 53 tests passed.

Verified the permanent DPS bonus beside the total in Chromium. Twice-upgraded Fire showed 22 (+12), and twice-upgraded Water with Pressure showed 27 (+20). Crystals at base DPS displayed the total alone.
