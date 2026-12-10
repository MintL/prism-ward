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

### Magma

- [x] Use drifting molten seams, swelling bubbles and falling droplets for both the crossing and lingering pool. Remove the symbol and range rings. Match the 1.35-tile Steam radius for entry and damage.
- [x] Apply continuous damage inside the pool. A 2.7-second crossing deals 1.5 times combined permanent beam DPS. Base Fire and Earth deal 10 DPS. The pool keeps its strength for 2.4 seconds after separation.
- Verified the Fire and Earth preview, inspector and active wave in Chromium. The road, beams and HP bars remained visible. Tested boundary damage, leaving the pool and save restoration. All 39 tests and the build passed.

### Quieter Magma

- [x] Reduced the pool and damage radius to 1.2 tiles. Kept the 10 DPS base rate, giving 24 damage on a center crossing. Steam remains at 1.35 tiles.
- [x] Replaced flying drops and entry sparks with dark, faceted stones that slowly roll through a softer glow. Verified the preview and active wave in Chromium with visible road edges, beams and HP bars. All 39 tests and the build passed.

- Softened the Magma boundary with a gradual fade into the paving and smaller, lower stones at the edge. Verified the preview and active wave in Chromium, all 39 tests and the build. Damage and radius are unchanged.
