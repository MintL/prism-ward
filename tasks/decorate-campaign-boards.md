# Decorate the four campaign boards

Number: 20
Phase: Planning

## Outcome

Each board has scenery that makes its location recognizable from the play camera and keeps the road, pedestals and beam crossings easy to see.

## Next action

Andreas reviews the [Moonwell sketch booklet](../output/pdf/moonwell-kit.pdf) before any modeling. After review, apply the requested revisions and use the furnace S-bend as the first assembly test. Campaign layouts are still open.

## Decisions

- Follow the [crystal-based art direction](../prism_ward_style.md) for buildings, machinery, materials and prop footprints.
- Andreas chose Moonwell. The large decorative towers looked too much like active towers. In the [revised view](../docs/art/moonwell/00-overlook-hud.png), open water separates the road from the ruins. Reserve a floating gem over a circular socket for player towers.
- Keep all reusable assets side by side in one Blender file. Build a test level from linked instances after each pass, document problems and revise the source assets before trying again. Target Three.js with GLB exports.

## Proposed Moonwell kit

- [A. Path and sockets](../docs/art/moonwell/01-path.png) and [B. Bridge supports](../docs/art/moonwell/02-bridge.png). Use a one-unit grid, quarter turns, flush paving and edge pivots for trim. Try two-cell and one-cell spans with a common pier height. Attach the same A6 socket to every B4 bracket.
- [C. Landmarks](../docs/art/moonwell/03-landmarks.png). Allow 3×1 for the entrance and 3×2 for the core. Put other monuments across the water. Check clearance beside the core approach socket.
- [D. Cliffs and water](../docs/art/moonwell/04-water.png) and [E. Garden details](../docs/art/moonwell/05-garden.png). Keep foam, falls and foliage separate so the same bank can be dressed differently. Test water motion in Three.js. Leave combat effects under the existing game renderer.
- [F. Player towers](../docs/art/moonwell/06-crystals.png) and [G. Constructs](../docs/art/moonwell/07-constructs.png). Prioritize F1–F4 and G1–G3 for the current prototype. F5–F6 and G4–G6 cover future campaign content. The sheets illustrate shapes at different magnifications. Use the revised scene for relative scale.

## Open questions

- Which sketches need changes before the first Blender pass?
- Which landmarks give the other three boards their own identity, and which foundry assets can they share?

## Implementation

- [x] Sketch 42 designs and review the revised setting under the current HUD.
- [ ] After review, make a Blender library with shared materials, stable names, cell-centered origins and named socket and beam anchors. Keep the display layout separate from export transforms.
- [ ] Assemble the S-bend in a second scene. Record gaps, blocked sightlines, repetitive patterns and awkward joins with screenshots. Revise the library and reassemble. Try a tight hairpin with the same parts and repeat until the kit matches the approved view at play size.
- [ ] Load exported GLBs in Three.js. Verify scale, axes, shared materials, animations, transparent surfaces and performance with repeated instances.
- [ ] Choose landmarks and mark their footprints on each accepted layout.
- [ ] Place scenery on each [playable board](build-campaign-levels.md), keeping tall props clear of combat lanes.

## Verification

Checked all seven labeled sheets and the revised 1536 × 1024 Moonwell painting with the browser's Wave 5 HUD and Magma inspector. Both firing crystals, their beams and the crossing remain unobstructed. The two-cell deck rule in `art/furnace-yard.py` applied to `src/furnace-level.json` gives 84 paving cells. All nine socket positions sit outside the deck and each touches one road edge. One rotating bracket should fit all nine. Physical fit and animation still need testing.

Play a wave on each decorated board at default zoom in daylight and at night. Check that enemies stay visible around bends and that beam previews and active crossing markers remain readable. Record any follow-up in the [board clarity review](board-readability.md).
