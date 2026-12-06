# Support directional and same-element crossings

Number: 9
Phase: Planning

## Outcome

The ward can represent a crossing’s tile, both participants and their firing directions throughout rotation, movement and reload.

## Next action

Compare the six existing reactions with the planned pairs and identify which need direction, stored charge or effects that survive rotation.

## Decisions

- The demo spans multiple levels with progression between them.

## Proposed implementation

- [ ] Represent unordered element pairs while retaining each source and direction. Preserve the six implemented mixed effects.
- [ ] Define entry, continuous contact, exit and removal handling so persistent hazards and per-enemy state have explicit lifetimes.
- [ ] Exercise a same-element pair and distinguish active crossings from lingering hazards in inspection.

## Verification

Run the Ice and Earth regression suite. Rotate and lift either source while a pack occupies its crossing, then reload and compare the resulting state.
