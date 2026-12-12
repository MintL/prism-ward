# Decorate the four campaign boards

Number: 20
Phase: In progress

## Outcome

Each board has scenery that makes its location recognizable from the play camera and keeps the road, pedestals and beam crossings easy to see.

## Next action

Choose the remaining campaign layouts and landmarks with Andreas. Use the [Moonwell library](../art/moonwell/Moonwell.blend) and [assembly guide](../art/moonwell/USAGE.txt) for placement. The playable S-bend uses Moonwell. The hairpin remains an assembly study.

## Decisions

- Follow the [crystal-based art direction](../prism_ward_style.md) for buildings, machinery, materials and prop footprints.
- Andreas chose Moonwell. The large decorative towers looked too much like active towers. In the revised view, open water separates the road from the ruins. Reserve a floating gem over a circular socket for player towers.
- Keep all reusable assets side by side in one Blender file. Build a test level from linked instances after each pass, document problems and revise the source assets before trying again. Target Three.js with GLB exports.

## Moonwell kit

- A. Path and sockets and B. Bridge supports. Use a one-unit grid, quarter turns, flush paving and edge pivots for trim. Try two-cell and one-cell spans with a common pier height. Attach the same A6 socket to every B4 bracket.
- C. Landmarks. Allow 3×1 for the entrance and 3×2 for the core. Put other monuments across the water. Check clearance beside the core approach socket.
- D. Cliffs and water and E. Garden details. Keep foam, falls and foliage separate so the same bank can be dressed differently. Test water motion in Three.js. Leave combat effects under the existing game renderer.
- F. Player towers and G. Constructs. Prioritize F1–F4 and G1–G3 for the current prototype. F5–F6 and G4–G6 cover future campaign content. The sheets illustrate shapes at different magnifications. Use the revised scene for relative scale.

## Open questions

- Which landmarks give the other three boards their own identity, and which foundry assets can they share?

## Implementation

- [x] Sketch 42 designs and review the revised setting under the current HUD.
- [x] After approval of the sketch booklet, build the 42-piece library with shared materials, stable IDs, local origins and named socket and beam anchors. Keep display transforms separate from export.
- [x] Assemble and revise the S-bend and hairpin from the same collections. Compare with the Moonwell concept at play size.
- [x] Load the [catalog GLB](../art/moonwell/moonwell.glb) in Three.js. Check scale, axes, shared materials, animations, transparency and repeated instance counts.
- [ ] Choose landmarks and mark their footprints on each accepted layout.
- [ ] Place scenery on each [playable board](build-campaign-levels.md), keeping tall props clear of combat lanes.

## Assembly notes

- First pass. Overlapping caps turned the socket centers black, repeated arches made the bridge look mechanical and ivy hung over gaps. The core also obscured the entrance on the returning hairpin. Cut open the socket rims, place ivy on solid spans, vary the banks and turn the core toward the last stretch.
- Second pass. The wider bank filled the gap below the entrance but buried the upper crystal base. Recess the shore at the entrance and sockets, fit trim around elbows and place arcade fragments on islands across open water.
- Third pass. A shadowed S-bend render submitted 2,227,548 triangles. Reduce bevels, simplify moss, rock clusters and water tiles, and batch repeated scenery by source mesh. Preserve named anchors during GLB optimization.
- Fourth pass. The small constructs blended together and the shield hid its bearer. Separate the plates, accent the eyes and ears, shift the shield aside and tint the translucent shell and wraith. See the cast and crystals.
- Final pass. Add a dedicated portal texture, moving water in Three.js and haze behind the combat area. Check the entrance and Magma crossing and the hairpin. The crossing is a Blender staging aid. Live reactions remain in the game renderer.

## Verification

Checked all seven labeled sheets and the revised 1536 × 1024 Moonwell painting with the browser's Wave 5 HUD and Magma inspector. Both firing crystals, their beams and the crossing remain unobstructed.

Reopened the Blender 5.2 file and checked four scenes, 42 marked collections and five packed ImageGen maps. The S-bend uses 84 paving cells and nine sites from `src/furnace-level.json`. The hairpin uses 48 cells and six sites. Each site has one B4 bracket and one empty or occupied socket outside the road. Re-exporting the S-bend from the saved file reproduced all 734 placements. A clean rebuild reproduced both JSON layouts.

The GLB validator reported no errors or warnings. Loaded all 42 prototypes at the origin and checked motion on all 12 clips. With the game camera at 1280 × 840 and PCF shadows, the daytime S-bend used 266 draws and 864,462 triangles. The night hairpin used 274 draws and 817,094 triangles. These are renderer counts, not device frame rates. Checked both layouts and individual models in the viewer, including a 390 × 785 viewport. All 53 Node tests and both Vite builds passed. Vite flagged chunk sizes over 500 kB.

The local preview link refused connections after its Vite server stopped. Restarted it and checked the S-bend in the in-app browser. Added a standalone viewer for direct use from disk. With browser networking disabled, both layouts rendered, all 42 assets appeared in the selector, and individual models and lighting controls worked.

The playable S-bend instances Moonwell scenery and uses the ward simulation to place the four crystal types and spawn clay constructs, golems and runners. The Fire and Earth opening at `/?opening=magma` has its own save slot. Verified the Magma inspector and [a live wave with the original HUD](../docs/art/moonwell/playable-magma.jpg). Mouse and touch swaps, save restoration and aiming passed browser checks. All 53 Node tests and the production build passed.

All six Moonwell tower jewels now spin clockwise as viewed from above. Each turn takes 12 seconds at a constant 30 degrees per second, including during fast-forward. Verified all six exported rotation tracks start at zero seconds, finish at 12 and hold that angular speed between samples.

Play a wave on each decorated board at default zoom in daylight and at night. Check that enemies stay visible around bends and that beam previews and active crossing markers remain readable. Record any follow-up in the [board clarity review](board-readability.md).

Removed the superseded foundry assets, concept sheets and generated previews from the repository. The asset viewer is now local only.
