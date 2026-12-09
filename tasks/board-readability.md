# Review board clarity and combat feedback

Number: 15
Phase: Planning

## Outcome

Players can follow a pack, read facing and identify an active crossing throughout the busiest level.

## Next action

Choose the busiest approved wave and inspect it at default zoom in both lighting modes.

## Decisions

- The demo spans multiple levels with progression between them.
- Depends on Build the four campaign boards.

## Implementation

- [ ] Check silhouettes, crystal colors and prop footprints against prism_ward_style.md on each map.
- [ ] Tune cues for beam direction, crossing activation, enemy state and core hits. Assess optional sound cues and provide a mute control if used.
- [ ] Check HUD overlap, target selection and performance during dense reactions on desktop and phone.

## Verification

Capture matching day and night views during play. Use them to verify the road edges, half-cell beams, preview, crossing marker and enemy silhouettes remain distinguishable.

### Furnace prototype feedback

- Kept the steam plume and damage rules intact. Each burst identifies its targets so recent beam contact cannot mask a hit. Defeated constructs briefly flash and break into their own parts at the point of impact. Reduced motion skips the recoil and breakup.
- Verified the opening preview, lethal hit and breakup in desktop Chromium. The road, beams and vapor boundary remained visible. All 33 tests passed, including repeated hits and lethal target identity. The production build passed. Campaign-wide checks remain open.
