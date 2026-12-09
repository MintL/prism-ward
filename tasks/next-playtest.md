# Test local beam coverage in the furnace yard

Number: 3
Phase: In progress

## Outcome

Find out whether choosing a pedestal feels consequential when a crystal can defend only part of the S-bend. The player should be able to watch one stretch of road, spot a leak and identify a useful neighboring socket.

![Playtest sketch showing a group of constructs approaching a marked turn.](images/next-playtest.png)

## Decisions

- Implement limited range and more placement choices first. Keep click-to-steer and lock for this playtest. Pre-wave aiming and automatic tracking are separate design questions.
- Initially tested 4.5 tiles from the center of the pedestal in every direction. Clip at the yard boundary, taper the visible tip and use the same endpoint for beam contact and crossings.
- Add an intake ledge, east bridge socket, bridge overlook and near gallery socket. Append them after the original five so existing saves keep their pedestal assignments.
- Start Fire on the intake ledge and Water on the upper gallery with Steam on the road. Ice and Earth remain available to try a second defense.
- Open the camera on the intake road and first bend. Use a closer intake-and-crossing view on phones. Fix zoom for each screen size and let the player pan downstream. Try this framing on the existing furnace before deciding how much longer a future level should be.
- Reduce furnace enemy health to one quarter of the earlier values. Keep beam damage and armor rules intact. Existing runs retain each enemy’s remaining health percentage.
- Extend reach to six tiles and restore the broad elemental beam in Ready. On contact, send brighter pulses down its full length.

## Next action

Play the opening wave, place the reserve crystals, then replay with a different bridge or gallery placement. Observe whether a player can predict the last enemy a beam will touch and explain which stretch the new placement gives up.

## Open questions

- If neighboring sockets rarely make a useful crossing, try moving the sockets closer. If a single heading routinely covers several galleries, shorten the beam.
- Does watching a local defense resolve feel rewarding enough to leave the crystals aimed during a pack?

## Implementation

- [x] Limit furnace beam reach in setup, aiming, combat and crossing detection.
- [x] Add four local socket choices and start with a reachable crossing.
- [x] Verify endpoint behavior, save restoration and board readability in play.

## Verification

- All 28 simulation tests passed, including range at and beyond the tip, boundary clipping, swept crossings and save restoration. The production build passed.
- A Chromium playtest found nine pedestal controls and the opening Steam crossing. Selected the east bridge socket, installed Ice and started the wave. Desktop (1100 × 740) and phone (390 × 844) captures showed the route, short beam tips and crossing marker during combat.
- Player observation and wave-balance tuning remain open.
- Camera playtest passed in Chromium. At 1100 × 740 the opening uses 1.40× the previous default zoom. Verified drag, zoom out, restoring a custom view on reload, and resetting to the intake. At 390 × 844 the opening fits the length of the intake road across the narrow screen, leaving much of the compact yard visible below it.
- Verified the selected Fire crystal changes from Ready to Firing on contact and back to Ready in Chromium. The thin guide and crossing marker stay visible between packs.
- Simulated seeds 1 through 20 at 30 updates per second. Left the starting Fire/Water pair fixed, installed Earth on West bridge and Ice on East bridge with their default headings. With the old health values this cleared wave one 11/20 times and wave two 0/20 with Earth upgrades. With the new health values it won all three waves 20/20 with Fire upgrades and averaged 3.3 core energy remaining. The unassisted starting pair alone cleared wave one 16/20 times after tuning (previously 0/20). All 29 tests and the build passed.
- Checked the six-tile version in Chromium during the opening wave. Captured the full-width Ready beam and bright Firing pulse, with the crossing marker visible in both states. All 29 tests and the production build passed.
- Verified fixed zoom in Chromium on portrait and landscape phone sizes and at desktop size. Wheel and two-finger pinch left the game zoom fixed, touch dragging panned, restart returned to the intake and both zoom buttons were absent. All 29 tests and the build passed.
- Verified Restart wave with a rotated Fire crystal and newly placed Earth crystal. Both preparations survived a paused-game reload, a running retry and the Retry wave action from a simulated loss. Each retry returned to Ready. All 29 tests and the build passed.
- Replaced pointed beam ends with a full-width fade over the last tile, shortened for boundary-clipped beams. Verified Ready and Firing screenshots in Chromium, including the Steam marker. All 29 tests and the build passed.
