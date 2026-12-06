# Design paths, pedestals and encounters for the four demo levels

Number: 1
Phase: Planning

## Outcome

Four gameplay briefs specifying the route, pedestal positions, waves and crystal choices for each board. Use each accepted layout for [board construction](build-campaign-levels.md) and [level decoration](decorate-campaign-boards.md).

## Next action

Play the furnace S-bend at the normal game URL. Try sweeping Steam Burst ahead of a pack, switch crystals, and judge whether the far road and crossing stay readable from the oblique camera. Use the [earlier layout interview](interviews/campaign-levels/path-choices.html) when comparing other boards.

## Layout ideas under discussion

- Andreas proposed an S-bend where one beam cuts across several stretches of road. Pedestals aimed along different stretches can each create a crossing with that beam, letting the player choose which pass triggers which reaction.
- A second candidate is a tight hairpin where a Steam Burst on the return leg could catch trailing enemies on the approach. Check road spacing against the burst radius before assigning it to a board.

## Decisions

- The current playable level replaces the intake with a grid-based S-bend around a furnace shaft. Fire and Water start socketed. Ice and Earth start in inventory, with empty sites at the east turn, west bridge and core approach. The player directly controls one crystal while the other holds its heading.
- Use Blender for the furnace scenery, including the massive north wall behind the upper gallery and the lower service works extending beneath the near road. Distance fog and denser haze below the deck fade the outer foundry. Keep the raised oblique camera and visible bridge supports under review during play.
- The demo has four levels, five enemy types and six elements. Victories unlock levels and crystal types.

## Open questions

- What makes each board distinct? Where do the road, bends and build sites go?
- Which enemies appear together, and what placement or rotation should the player discover?
- Which crystals are available in each level, and which victory introduces each unlock?
- How should the final encounter draw on earlier levels?

## Implementation

- [ ] Draft a brief for each board covering its objective, layout, waves, available crystals and encounter sequence.
- [ ] Trace the unlocks across all four briefs and check the player can obtain each intended counter in time.
- [ ] Review the briefs with Andreas and record the accepted designs and outstanding revisions.

## Verification

Each agreed brief describes a board someone can build and a player decision someone can observe. Record which briefs Andreas has accepted.

The furnace aiming prototype passed simulation checks for the route, fractional headings, bounded rays and Steam Burst entry. Browser checks exercised steering, switching crystals mid-wave, holding aim, pause, reload and reset. Campaign order and balance remain open.

The playfield fills the window. Verified the fullscreen toggle and access to all five sites at desktop, portrait and landscape sizes. Tested placing Ice and Earth during a wave and resolving six distinct crystal pairs at one crossing. Rebuilt the Blender yard to remove overlapping deck and masonry faces and give the pipework and machinery clearance.

Verified click-to-control during a running wave. Mouse movement steers the selected crystal and the next playfield click locks its heading. Switching to Water leaves Fire at its locked bearing.
