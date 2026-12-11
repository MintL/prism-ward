# Test local beam coverage in the furnace yard

Number: 3
Phase: In progress

## Outcome

Find out whether choosing a pedestal feels consequential when a crystal can defend only part of the S-bend. The player should be able to watch one stretch of road, spot a leak and identify a useful neighboring socket.

![Playtest sketch showing a group of constructs approaching a marked turn.](images/next-playtest.png)

## Decisions

- Keep the top HUD on one row, shrinking the health meter first. Preserve the raised camera angle and tile scale in narrow desktop windows by showing less of the road beyond the opening crossing.

- Keep panels flat with square corners and a single copper border. Use clipped corners and a dark inset rim on HUD buttons. Reserve the copper fill for primary and selected actions.

- Use the wave title’s Georgia typeface for titles and numeric readouts throughout the HUD and dialogs.

- Put wave retries, wave selection, lighting and New game in the Escape menu. Keep the current defense and wave-start life when changing waves. Preserve the previous pause and speed settings when returning to play.

- Show core life as a bar aligned with the desktop inspector. Keep the heart and value without a caption. Leave score, Essence and Skills out.

- Dock the desktop inspector on the left. Compare Attack with the strongest owned crystal. All beams deal continuous damage, so Rate of Fire reads Continuous. Keep the compact bottom panel on phones.

- Use the same bottom inspector for crystals and reactions. Select before using Move or Aim. Keep direct dragging for quick moves.
- Apply rewards directly. New crystals wait for an empty pedestal, upgrades apply on selection and sharpening applies on cut choice. Keep old unplaced crystals accessible for saved runs.

- Allow direct pedestal moves and swaps before removing inventory. Swaps preserve both beam headings. Empty pedestals use their default facing.

- Extend this furnace playtest to ten waves. Keep the opening three intact and introduce small, fast clay runners in wave four. Starting values are 1.7× walking speed and 65% light health. If runners routinely slip through a well-aimed bridge beam, lower their health.

- Implement limited range and more placement choices first. Aim while Ready or running. Preview with the live beam and crossing active. Commit spends four seconds turning the pedestal and relighting the lens and beam. Keep placement, swaps and quick rotation locked, and aim only while time advances. Keep inspection and panning available. Restart wave returns to Ready with the setup intact.
- Initially tested 4.5 tiles from the center of the pedestal in every direction. Clip at the yard boundary, taper the visible tip and use the same endpoint for beam contact and crossings.
- Add an intake ledge, east bridge socket, bridge overlook and near gallery socket. Append them after the original five so existing saves keep their pedestal assignments.
- Start Fire on the intake ledge and Water on the upper gallery with Steam on the road. Ice and Earth remain available to try a second defense.
- Open the camera on the intake road and first bend. Use a closer intake-and-crossing view on phones. Fix zoom for each screen size and let the player pan downstream. Try this framing on the existing furnace before deciding how much longer a future level should be.
- Raise the viewing angle so the two starting crystals and the road between them are easier to distinguish. Keep the camera close enough for the bridges to move past the pipe gallery, boiler hall and north wall at different rates. Dragging follows the paving and stops at the yard bounds.
- Reduce furnace enemy health to one quarter of the earlier values. Keep beam damage and armor rules intact. Existing runs retain each enemy’s remaining health percentage.
- Extend reach to six tiles and restore the broad elemental beam in Ready. On contact, send brighter pulses down its full length.

- When different elements meet, both beams end at the first mutually reachable reaction. If the nearest choices form a cycle, prefer the shortest combined travel distance. Recompute the arrangement as the player aims.
- Limit the furnace to Fire, Water, Ice and Earth. Steam Burst and Magma cover crowd damage, Flash Freeze and Mud provide control, and Thermal Shock and Fracture counter armor. The inspector shows the reaction name, beam combination and a short description of the effect.
- Show a distinct physical marker and an effect circle for each pair. Steam uses the visible vapor for its entire 1.35-tile trigger and damage area. Start other circles at 0.65 tiles and reduce this if neighboring circles obscure each other.

## Next action

Watch whether a player lets a runner through to preserve an upstream crossing when another pack approaches. Compare bridge coverage with the benefit of a reaction at the bend. Observe whether a player can predict the last enemy a beam will touch and explain which stretch the new placement gives up.

## Open questions

- If neighboring sockets rarely make a useful crossing, try moving the sockets closer. If a single heading routinely covers several galleries, shorten the beam.
- Does watching a local defense resolve feel rewarding enough to leave the crystals aimed during a pack?

## Implementation

- [x] Show a visible translucent beam, the predicted reaction and its footprint while aiming. Keep the current beam live until commit, turn the pedestal and round lens offline, then flicker back on.

- [x] Fit the intake and first bend to the space around the HUD. Keep the inspector space stable through selection and let the horizontal health meter contract beside the wave controls.

- [x] Stretch the core meter fill to the available height and keep equal insets above and below it at fractional HUD scales.

- [x] Disable Tab and Shift+Tab selection across the game and dialogs. Bind Space to start, pause and resume through the existing wave button.

- [x] Keep panel and dialog frames square. Restore the bevel on shared HUD buttons.

- [x] Share the display font across headings, inspector names, counters, stat values and wave choices.

- [x] Add the top-right menu button and Escape menu. Share the HUD panel, heading, button, icon button and meter components across the board and dialogs. Document their use in the HUD guide.

- [x] Halve the extra desktop HUD scaling after playtest feedback, capping it at 1.5×. Keep the compact layout unchanged.

- [x] Add fast-forward beside Play with F as its shortcut. Use two normal simulation steps per frame at 2×. Keep the double arrow visible in both states and use the Play button’s copper fill at 2×. Match the inspector border and background to the wave panel.

- [x] Start with no crystal selected and hide the inspector when the selection clears. Keep reward targeting available.

- [x] Replace score with a 15-life bar matching the inspector width. Preserve damage in older saves.

- [x] Draw the wave button’s play and pause symbols with the same angular outlines as the other HUD icons.

- [x] Show the run total beside life and preserve it across saves. Restarting a wave rolls back that wave’s banishments.

- [x] Remove wave status and banished progress from the panel. Keep enemy totals and place a fixed-width button outside the panel. Use a flat copper fill, bold text and a dark inset frame. Show enemy icons and counts with names available on hover or by screen reader.

- [x] Center wave controls and show Normal, Armored and Fast totals from the spawn rules. Dim absent types.

- [x] Lead with the reaction name and simplify all six descriptions.

- [x] Add a framed desktop inspector, socket illustration, live meters and left camera inset.
- [x] Fit the intake between the controls, preserve the ground position of old saves and extend the foundry beyond the edges of a pan.

- [x] Place crystal actions in the top-right corner of the bottom inspector, above Start wave.

- [x] Show Attack and Rate of Fire below the crystal type. Removed upgrade count and beam state after checking desktop and mobile layouts. Remove player-facing IDs and location names.

- [x] Replace the inventory grid with crystal and reaction details, Move and Aim controls, and direct reward placement.

- [x] Escape or right-click cancels aiming and restores the previous heading and crossings.

- [x] Drag a crystal to move or swap it while Ready, keeping upgrades and cuts attached.

- [x] Limit furnace beam reach in setup, aiming, combat and crossing detection.
- [x] Add four local socket choices and start with a reachable crossing.
- [x] Verify endpoint behavior, save restoration and board readability in play.
- [x] End reacting beams at their meeting and re-evaluate competing pairs when aiming.
- [x] Give the six furnace reactions distinct range circles, physical markers and roles in the inspector.

## Verification

- Checked 34 window sizes in Chromium, including 610 × 1024, 960 × 579, 960 × 580, 1480 × 510 and 3440 × 1440. Selecting Fire left the camera still in each. Checked wave 10 at 70 widths with full and damaged health and the longest action label. Verified aiming, Steam Burst inspection, day and night combat, pause and panning at nine sizes. Updated both HUD examples. All 49 tests and the production build passed.

- Chromium pixel checks found equal top and bottom gaps at 15, 7 and 1 life across 12 widths from 390 to 2880 px at both 1× and 2× pixel density. Checked the full desktop and damaged phone views in game. All 48 tests and the build passed.

- Verified in Chromium that Tab and Shift+Tab clear button focus without cycling. Space started, paused and resumed once per press, left fast-forward unchanged and respected Aim and the Escape menu. The production build and all 48 tests passed.

- Checked the restored button bevels and square panels in Chromium at 1280 × 800 and 390 × 844. Updated both style guide examples. All 48 tests and the build passed.

- Verified Georgia headings and values in Chromium across the HUD, wave selector and reward dialog. Checked the flat frames at eight widths from 320 to 1920 px, then refreshed the desktop and phone examples. All 48 tests and the production build passed.

- Checked the menu in Chromium on desktop, phone and short landscape layouts. Verified Escape, aim cancellation, touch selection of wave 10, reload, lighting, frozen combat, manual pause, 2× speed, restart and New game confirmation. Reviewed the road, beam preview and Steam crossing. All 48 tests and the production build passed.

- Checked eight desktop sizes from 960 × 580 to 2560 × 1440 in Chromium. The health bar matched the inspector and the longest wave label cleared both adjacent groups. After halving the extra scaling, the wave controls measured 54 px at 1920 × 1080 and 65 px at 2560 × 1440. Checked Fire, aiming, cancellation, Steam Burst, night combat at 2× and the compact 390 × 844 layout. The route and crossing stayed visible.

- Documented the [in-game HUD](../prism_ward_style.md#in-game-hud) and checked the Fire inspector in Chromium at 1280 × 800 and 390 × 844. The examples show normal speed and fast-forward.

- Verified idle inspector dismissal, crossing selection, Escape and mobile wave start in Chromium. Checked the simplified inspector and speed controls from 320 to 1180 px. F and click toggled speed without unpausing. A measured frame at 2× ran two 0.06 s steps versus one normal step. Checked both button states at 1100 and 390 px. All 47 tests and the build passed.

- Verified the 15-life bar at 38 widths in Chromium. Desktop bar and inspector widths matched. A previous 4/5 save loaded at 14/15 and kept that value on wave restart. All 47 tests and the build passed.

- Verified both symbols through start, pause and resume in Chromium at 1100 and 320 px. All 47 tests and the production build passed.

- On December 10, 2026, checked the top-left counters in Chromium during aiming, Steam inspection and combat. The route and beams stayed visible. Score advanced on banishment, survived a paused reload and returned to its starting value on wave restart.
- Verified the caption-free heart and trophy on desktop and phone, including a save with the skill tree previously open. Checked the largest score and long wave labels at 38 widths from 320 to 1440 px. All 47 tests and the production build passed.

- On December 10, 2026, checked the raised camera in Chromium on desktop and emulated phones. Aiming, Steam selection, day and night combat, touch dragging, reload and reset passed. Both starting crystals and the crossing were selectable in landscape at 844×390. The production build and all 46 Node tests passed.
- Measured one 80 px horizontal drag per layout on December 10, 2026. At 1280×800 the pipe, flue and wall moved 51, 44 and 40 px. At 390×844 and 844×390 they moved 44, 37 and 33 px. If the wall moves more than 60% as far as the paving, bring the camera closer and recheck the first bend and beam endpoints.

- Verified the icon-only wave preview and separate framed button in Chromium at 1100, 390 and 320 px. Button width stayed fixed across Start, Pause and Resume. All 47 tests and the build passed.

- All 46 tests and the build passed. Verified enemy counts against spawns for all waves. Chromium checked wave controls at desktop and phone widths, including wave 10 with 24 normal, 8 armored and 16 fast enemies.

- Chromium confirmed Steam Burst above Fire + Water and the plain-language effect at 980×640 and 390×844. All 41 tests and the build passed.

- Checked Attack, continuous fire and reaction selection in Chromium at 980×640 and 390×844. All 41 tests and the build passed.

- Chromium checked Fire, aim and cancellation, Steam and Water at 1280×800 and 980×600, plus the compact layout at 390×844. The build and all 41 tests passed.

- Checked placement relative to the inspector’s top-right corner, cancellation and reaction selection in Chromium at 1100×740 and 390×844. All 41 tests and the build passed.

- Checked the stats row in Chromium at 1100×740 and 390×844, including switching to a reaction. All 41 tests and the production build passed.

- Inspector and rewards passed 41 Node tests and the production build. Chromium checked the desktop crystal and Steam views, Move to occupied and empty pedestals, Aim cancellation, and a phone-sized reward placement after an occupied tap. Test drafts applied a Fire upgrade to 16 DPS and a Kiln cut directly.

- Aim cancellation passed 41 Node tests and the production build. Chromium confirmed Escape, right-click on the yard or another crystal, left-click lock and normal right-click rotation.

- Direct relocation passed all 40 Node tests and the production build. Chromium verified mouse and simulated touch swaps, moving to the west bridge, reloading, aiming and starting combat. The route, beams and Steam crossing remained visible.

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
- Verified all six recipe markers, inspector roles and two simultaneous reactions in Chromium. Checked Thermal Shock on a 390 × 844 phone layout. The production build and 33 tests passed, including crossing priority, interrupted beams, reaction radii and armor removal.
- On December 9, 2026, the opening pair cleared wave one in 11 of 20 seeded simulations. With Earth on West bridge, Ice on East bridge and Fire upgrades between waves, all 20 runs finished the level with an average of 3.75 core energy remaining.
- Increased Steam’s trigger radius from 0.32 to 0.65 tiles and scaled the grate to match. The blast reaches 1.35 tiles. Verified both rings on a 390 × 844 phone layout and in boundary tests. On December 9, 2026, the starting pair cleared wave one in 20 of 20 seeded runs. All 33 tests and the build passed.
- Added a continuous simmer across the Steam blast circle. Checked two frames of the opening wave at 390 × 844 in Chromium. The wisps change shape and position while the grate, beams and outer ring remain visible. All 33 tests and the build passed.
- Removed Steam’s grate and rings. Verified entry at the cloud edge, repeated entries, damage boundaries, and mobile inspection. All 33 tests and the build passed. On December 9, 2026, Fire and Water with Fire upgrades alone won all 20 seeded runs, averaging 1.9 core energy left. Check whether Steam leaves enough work for downstream defenses.
- Added a yellow armor bar above golem health. Checked full, half and depleted armor alongside an ordinary heavy in a staged wave-two save at 390 × 844 and 1100 × 740 in Chromium. All 33 tests and the build passed.
- Verified the furnace wave lock in Chromium on December 10, 2026. Starting while aiming ended steering. Mouse movement, right-click and R left the setup unchanged during play and pause. After reload, Restart wave preserved the setup and enabled rotation again. The route, Steam cloud and crystal inspector remained readable. All 37 tests and the production build passed.
- On December 10, 2026, 20 of 20 seeded runs at 30 updates per second cleared ten waves with the first offered crystal placed along West bridge and subsequent upgrades applied to it. Upgrading only the original Fire crystal lost at wave three in all 20 runs. Verified the wave-ten counter, small runners, road, beams and Steam in Chromium at phone and desktop sizes. All 38 tests and the production build passed.

- Reproduced a missed aim lock after a camera pan in Chromium. Aiming now captures the board pointer and locks on release. The crystal description stays visible throughout. Verified the same pan sequence, repeated mouse locks, Escape and right-click cancellation, and touch drag/release. All 53 tests and the production build passed.

- Combat aiming passed all 54 tests and the production build. Chromium verified the offline Fire crystal, loss and restoration of Steam, mouse release, Escape, pause and phone-sized touch aiming. Balance against escaped runners awaits player observation.

- Verified live aim preview, cancellation, the offline turn, and the new Steam location with Chromium mouse and touch controls. Reviewed the lens, route, crossing and preview at board scale. All 55 tests and the production build passed, including pause and save restoration during a turn.

- Thinned the lens housing, rim and glass. Increased preview beam opacity and added the predicted reaction effect, a dashed footprint and its name. Chromium verified a live Steam crossing alongside its preview, cancellation, commit and touch aiming. All six recipes matched their committed locations in the simulation. All 56 tests and the production build passed.

- Preserved the elemental facet and lens colors during the offline turn. Chromium showed red and amber Fire facets with the beam off. All 56 tests and the production build passed.

- Smoothed the fade at the old heading and staggered the stronger restart pulses across crystal, lens and beam within the two-second turn. Chromium sampled 33 frames per turn in both motion settings, confirming separate ignition times, smooth shutdown at a fixed heading and a continuous rise with reduced motion. All 56 tests and the build passed.

- Doubled the committed aim cycle to four seconds of game time. Beam damage resumes at 3.4 seconds. Chromium verified the stagger and full duration with normal and reduced motion. All 56 tests and the build passed.
