# Prism Ward

Core Concept, Enemies, and Elemental Reactions

Prism Ward is a real-time tower defense game about an alchemist defending a core with a ward drawn in light. The playable Moonwell level uses a flat tactical grid on stone bridges above a spring. Enemies follow set paths and drain the core’s energy if they reach it. The player places crystals in engraved stone pedestals and aims them before each wave.

## Current furnace aiming prototype

See the [in-game HUD guide](prism_ward_style.md#in-game-hud) for layout, colors, controls and responsive examples.

The core starts with 15 life. Show Fragments beneath life inside the same health panel. Defeated constructs break into pieces that fall, rest briefly on the road, then swirl upward and fade. Credit each group when its fade finishes. Wave rewards become available after the final group pays out. Keep health, wave controls and view controls on one row. Show the heart, Health label and current/maximum life above a thin divider. Match the top-left health panel to the desktop inspector’s width when space allows. Keep both status rows readable on compact screens.

The playable Moonwell uses the original square-grid S-bend. Follow the road from the intake along the far gallery, back over the middle bridge, and along the near gallery to the core. Nine fixed pedestal sites span the yard. Fire and Water start on the intake ledge and upper gallery, crossing on the intake road. The optional `?opening=magma` playtest starts with Fire and Earth and saves separately. Start without a selection. Hide the inspector until a crystal, crossing or reward needs it. On desktop it sits to the left of the board with a crystal portrait and one Damage per second bar on a shared scale from zero to the highest DPS across all four base crystals and every owned crystal’s permanent upgrades and cuts. It measures permanent damage per second of beam contact, including upgrades and cuts. The camera reserves space for the panel. On narrow or short screens, use the compact bottom inspector with Move and Aim at its top right. The inspector uses the same thin border and dark surface as the wave panel. The top-center wave panel shows the current wave and wave controls. Press Space to start, pause or resume a wave when the wave control is available. Tab and Shift+Tab do not cycle through game controls. Toggle fast-forward beside Play or press F for 2× speed. Speed persists through pauses and saved waves. A new game starts at normal speed. Normal, Armored and Fast icons show the total number of each enemy type in that wave. Hide enemy types absent from the current wave. Cancel replaces those buttons during an action. Selecting a crossing shows the reaction name, then the two elements and a plain-language description of what happens to enemies. Ice and Earth are available as post-wave rewards. New crystals go straight into placement mode. Choose an empty highlighted pedestal before starting the next wave. When every site is accounted for, offer only improvements. Upgrade applies on target selection and Sharpen on cut selection. Both return to the affected crystal. Empty sockets on the hearth apron, east turn, west and east bridge, bridge overlook, near gallery and core approach offer local coverage. A lone beam reaches up to 6 tiles and fades smoothly at full width. When two different elements meet, both beams end at the reaction. They deal direct damage only along the remaining segments. Ready crystals project a full-width elemental beam. During contact, bright pulses travel down its length and an impact glint marks the farthest construct hit. While Ready, drag a crystal to an empty pedestal to adopt its default facing, or onto another crystal to swap them while keeping both pedestal headings. Cuts and upgrades follow each crystal. Dropping elsewhere cancels the move. Select a socketed crystal and choose Move to pick a destination, or Aim to steer its beam. Move the mouse across the yard to steer its beam continuously, then click the playfield to lock its heading. Press Escape or right-click while aiming to restore the previous heading. Touch uses drag and release. Both beams can meet between tile centers. While Ready or running, Aim shows a translucent elemental beam at the proposed heading. When a reaction would form, preview its effect and outline its affected area with a broken rim. The inspector names the predicted reaction. The round lens, live beam and crossing hold their current direction until release. Cancel discards the preview. Commit stops damage and breaks the crossing immediately. The light fades at the old heading before the pedestal and lens turn along the shorter arc. During the turn, the crystal and lens keep their elemental colors under the yard lighting while their glow is off. Near the end of the turn, the crystal catches first, then the lens, then the beam at its new heading. Each eases up to a bright peak, dips, then settles smoothly. Reduced motion uses a smooth staggered fade. Turning and ignition together take four seconds of game time. Placement, swaps and quick rotation stay locked throughout the wave. Pausing also locks aim. Players can still pan and inspect crystals and reactions. Steam Burst triggers as constructs enter the cloud.

Open on the intake road and its first bend. As the available view narrows, frame the intake arch and the starting Fire and Water crossing more closely. Keep the camera height and angle steady. Fit the zoom to the window and reserve room for the inspector even when it is hidden. Drag to pan along the route. Resetting the ward returns to the intake. Restart wave restores the core to its wave-start health and returns the current wave to Ready. Keep the latest crystal placements, inventory and headings so the player can revise the defense before starting again. Use an elevated perspective view that shows the walking surface, the depth of the shaft and both ends of each beam. The grid governs road construction and pedestal placement. The following intake, opening draft and quarter-turn guidance records the earlier design for comparison during this playtest.

### Game menu

Press Escape or use the top-right menu button to suspend play. Escape cancels an active aim or move first. Closing the menu returns to the previous speed and pause state. Restart wave restores the wave checkpoint. For playtesting, Select wave loads any furnace wave in Ready with the current defense and wave-start life. Skipping waves grants no rewards. New game asks for confirmation before replacing the run. Lighting can be switched in the menu.

## Furnace waves

The furnace runs for ten waves. The first three introduce clay constructs and armored golems. Waves 4–10 grow from 24 to 48 enemies in steps of four, with tougher walkers and shorter gaps between packs. Small clay runners appear from wave 4 and become more frequent in wave 7. They move 70% faster than walkers and have 65% of light construct health. They can overtake golems and spend less time in Steam. Aim along a straightaway or slow them to extend contact.

## Furnace reactions

Opening light constructs have 19–22 HP and heavies have 23–25 HP. Base beam damage per second is 10 for Fire, 7 for Water, 5 for Ice and 8 for Earth. Each damage upgrade adds 6 DPS. Four Steam pulses deal 1.5 times the combined permanent DPS of the two contributing crystals, including Pressure and excluding temporary Kiln heat. The starting pair deals 25.5 damage, increasing to 34.5 with one damage upgrade and 43.5 with two. The opening steam cloud clears Wave 1 on its own. Wave 2 requires an upgrade or another crystal. Its introductory golems have half base HP because full armor halves damage.

Only Fire, Water, Ice and Earth are in play. The post-wave rewards and research preview use these four elements. Each role has two recipes with different placement incentives. Select a meeting point to see its beam combination and effect.

| Role | Crystals | Reaction | What to build for |
| --- | --- | --- | --- |
| Crowd damage | Fire + Water | Steam Burst | Place the cloud across a pack’s route. Each construct takes a quarter of the crossing’s damage on entry and every 0.68 seconds while inside. Armor reduces each hit. |
| Crowd damage | Fire + Earth | Magma | Burn every construct in the pool continuously. Base Fire and Earth deal 10 DPS, or 24 damage over a 2.4-second center crossing before armor. Damage scales with combined permanent DPS. The pool lingers for 2.4 seconds after the beams separate. |
| Control | Water + Ice | Flash Freeze | Soak and stop each arrival so another beam has time to hit it. |
| Control | Water + Earth | Mud | Slow a procession. Each entry deepens the ruts until the reaction breaks or moves. |
| Armor penetration | Fire + Ice | Thermal Shock | Deal a burst through intact armor, even at the last bend. |
| Armor penetration | Ice + Earth | Fracture | Strip all armor on entry. Place it upstream of beams that can exploit the exposed target. |

A free beam passes through a matching element. For competing meetings, resolve a crossing that comes first along both beams, then reconsider the remaining beams. When preferences form a cycle, take the shortest total beam path. Equal distances use stable pedestal order. Aiming, moving or lifting a crystal recomputes all paths. Two pairs can meet independently in the same area.

Steam marks its own area with low vapor around the edge and rising wisps inside. Damage stops outside the 1.35-tile radius. A taller plume signals entry. New arrivals and overlapping clouds do not multiply damage. Magma has a 1.2-tile radius for entry and lingering damage. Dark molten stones slowly rise and roll back into the pool, with a soft glow between them and no ring or symbol. For this playtest the other circles have a 0.65-tile radius. Check whether a construct entering the ring reliably shows the effect and whether adjacent reactions stay readable. Reduce the radius if nearby defenses routinely overlap.

## Earlier concepts and future options

The sections below preserve the original intake and campaign ideas for reference. The furnace rules and four-element roster above govern the playable version.

## Camera and Board

Use a fixed, high orthographic camera with a slight tilt. The player can see the tops of the tiles and enough of each model to read its shape and facing. Keep pedestals low, draw beams close to the floor, and mark active crossings on their tiles. The enemy route and crossing markers should stay visible during combat.

Build the first board as a foundry intake yard. Run its paved service road from the furnace intake across a recessed utility trench to the core house. Carry the surrounding masonry and pipes beyond the camera frame, and keep tall machinery clear of combat lanes. Use simple 3D shapes. A faceted crystal on a squat base reads as a tower, a broad shield shows which way its bearer faces, and a translucent shell with smaller forms inside identifies the Glass Splitter.

## Beam Placement and Rotation

Enemies arrive in groups of one to three, staggered across the width and depth of the intake. All constructs walk at the same steady pace. Their paths drift laterally and round the bend within the road on the way to the core.

The intake yard starts with an empty pedestal at every build site. Each level starts with an empty inventory and two opening drafts. Choose an uncut Fire or Water crystal, or a veiled crystal that reveals a random element with one damage upgrade. The inventory has eight cells for loose crystals. Placing a crystal on a pedestal frees its cell. Lifting it returns the same crystal to an empty cell. After each non-final wave, choose one of three rewards. Upgrade adds beam damage to any owned crystal and can be taken repeatedly. Sharpen lets the player choose one of two elemental cuts for a crystal once per level, before or after damage upgrades. With the Kiln cut, a Fire beam heats each enemy separately. After two seconds of uninterrupted exposure, the target glows amber and that beam deals triple its current damage until contact breaks. The Ember cut instead leaves a lingering burn. Water can gain stronger contact damage or slow enemies in the beam. Select a socketed crystal and then an empty pedestal to move it directly. It adopts the destination pedestal’s facing and keeps its cut and upgrades. Crystals reset with the level.

Draw each beam half a square wide so the road edges remain visible. Every enemy occupying a covered cell receives the beam’s elemental effect. Entering a crossing cell triggers its reaction.

Give every build site its own row and column so beams can meet only at a right angle, whichever way the player rotates them.

Each pedestal projects a straight beam along a row or column and affects enemies along its length. Turn a pedestal 90 degrees to change which tiles it covers. When two beams cross at a right angle, their elements create a reaction on that tile. Some reactions spread along the path or travel with an enemy.

A beam aimed down a straight path covers a long stretch of the enemy route. Turning the same beam across another can trade that coverage for a reaction at a bend. For example, fire Lightning down the lane to strike incoming enemies, then rotate it across Water when a soaked pack reaches the bend and let the spark jump through the group.

## Enemy Roster

The enemies are escaped constructs and spirits from the alchemist’s workshop. Their bodies and movement give players a clue about how to fight them before they reach the ward.

| Enemy | Behavior and visual cue | What it asks of the player |
| --- | --- | --- |
| Clay Construct | A plain clay body and a steady walk. | Aim down a straightaway and learn how much damage sustained beam coverage can do. |
| Stone Golem | A heavy walker with stone plates. A yellow bar above its health shows remaining armor from spawn until the last plate breaks. | Choose where to strip its armor and where to deal damage to the exposed golem. |
| Shieldbearer | A broad shield turns with the bearer and blocks beams coming from the front. | Aim at its side or rear as it rounds a bend, or use Grounding to drop the shield briefly. |
| Glass Splitter | Smaller creatures move visibly inside a glass shell. They scatter along the path when it breaks. | Choose where to break the shell so the fragments emerge near a crossing that can catch them. |
| Wraith | A translucent spirit that becomes solid for a short time when it enters any active beam crossing. | Use the crossing to expose it, then aim ordinary beams along the next stretch of path. Flash Reveal extends the time it stays solid. |

### First Enemy Playtest

Start with Clay Constructs and Glass Splitters on a path with a straightaway and a bend. Let the player use Fire down the straightaway against the constructs, then turn it toward the bend when a Splitter approaches. A Fire and Earth crossing can leave a pool of Magma that keeps damaging the smaller creatures after the shell breaks. Watch whether players recognize the Splitter in time and deliberately choose where to break it.

### Ice and Earth playtest

Keep the opening Fire, Water and veiled draft. Add Ice and Earth to the ordinary post-wave crystal reward pool. Both accept damage upgrades and remain uncut for this playtest. Introduce the Stone Golem among the heavy walkers after the opening wave. Its stone plates chip away under Earth, reducing the protection they give against ordinary damage.

Test each crossing independently. Select an active intersection to inspect its elements, reaction name and effect in the bottom-left corner. Thermal Shock bypasses the Golem’s armor. Water soaks a dry enemy before Flash Freeze checks it on the same step. Magma persists briefly after a beam turns away. Mud keeps its accumulated ruts between packs until the crossing breaks. Fracture removes a Golem’s remaining armor for all following beams.

## Extended element concepts

The beam shows what its crystal carries. Reveal the beam path and crossing tile once the player places or rotates the crystal. When the reaction starts, show the elements combining on the board.

| Element | Beam effect | Visual cue |
| --- | --- | --- |
| Fire | Burns enemies while they occupy the beam. | Embers and heat shimmer |
| Water | Soaks enemies. They stay wet after leaving the beam. | Droplets and wet footprints |
| Ice | Slows enemies while they occupy the beam. | Frost along the beam and on enemies |
| Lightning | Strikes enemies as they enter the beam. | Sharp, branching sparks |
| Earth | Abrades enemy armor. | Grains of stone and chips of armor |
| Wind | Shoves enemies backward along their route. | A visible rush of air |
| Nature | Briefly roots enemies when they enter the beam. | Seeds and curling roots |
| Light | Marks a weak spot. The next damaging hit gets a bonus. | Bright motes that settle on the mark |

## Extended mixed reaction concepts

Each pair creates the same reaction whichever beam is horizontal. The direction of a beam still matters when the reaction follows it, as with Flame Jet and Spray.

| Crossing | Reaction | Effect |
| --- | --- | --- |
| Fire + Water | Steam Burst | An enemy entering the crossing releases scalding steam that damages nearby enemies. |
| Fire + Ice | Thermal Shock | The sudden temperature change deals a burst of damage that bypasses armor. |
| Fire + Lightning | Plasma | An arc latches onto an enemy and grows more damaging while it stays on the crossing. |
| Fire + Earth | Magma | A molten pool keeps burning enemies for a while after either beam rotates away. |
| Fire + Wind | Flame Jet | Fire shoots from the crossing in the Wind beam’s firing direction, hitting enemies lined up downwind. |
| Fire + Nature | Wildfire | Burning vines cling to enemies and spread fire to others they brush past. |
| Fire + Light | Searing Brand | Light burns a mark into the enemy. The next hit releases a burst of heat. |
| Water + Ice | Flash Freeze | Soaked enemies briefly freeze solid when they enter the crossing. |
| Water + Lightning | Chain Lightning | A spark jumps from an enemy at the crossing to nearby soaked enemies. |
| Water + Earth | Mud | The first enemy churns up the ground. Enemies following it sink deeper and move more slowly. |
| Water + Wind | Spray | Wind carries droplets downwind, soaking enemies outside the Water beam. |
| Water + Nature | Germination | A wet seed sticks to an enemy and sprouts farther down the path, rooting it in place. |
| Water + Light | Rainbow | Water fans out the Light beam and marks enemies across several nearby tiles. |
| Ice + Lightning | Shatter | Lightning cracks the ice on a chilled enemy, ending the slow early for a burst of damage. |
| Ice + Earth | Fracture | The crossing strips armor on entry. |
| Ice + Wind | Ice Slick | A gust slides enemies backward farther than a Wind beam can shove them on its own. |
| Ice + Nature | Frost Thorns | Frozen roots snap into sharp thorns and damage the enemy when it breaks free. |
| Ice + Light | Ice Lens | An ice crystal focuses Light down the lane, marking the lead enemy. |
| Lightning + Earth | Grounding | The earth carries away the charge and briefly drops an enemy’s shield, opening it to hits from any direction. |
| Lightning + Wind | Thunderclap | A shock wave pushes enemies away from the crossing. Enemies ahead move toward the core. |
| Lightning + Nature | Live Wire | Conductive roots link a group. Damage to one linked enemy is partly shared with the others. |
| Lightning + Light | Flash Reveal | A flash keeps wraiths solid longer than an ordinary crossing, giving downstream beams more time to hit them. |
| Earth + Wind | Sandstorm | Wind blasts grit across the surrounding tiles, stripping armor from a group. |
| Earth + Nature | Bramble Wall | Roots bind rubble into a barricade. Enemies break through it before advancing. |
| Earth + Light | Crystal Splinters | When an enemy’s armor breaks at the crossing, bright shards mark enemies behind it. |
| Wind + Nature | Seed Gust | Wind scatters seeds downwind. They take root where they land and snare enemies that step on them. |
| Wind + Light | Glowing Dust | Wind shoves enemies and sweeps Light’s motes downstream, marking enemies the motes touch. |
| Nature + Light | Overgrowth | Concentrated light spreads roots onto nearby path tiles, pinning groups around a bend or switchback. |

## Future same-element reactions

| Crossing | Reaction | Effect |
| --- | --- | --- |
| Fire + Fire | Inferno | Each enemy killed on the crossing feeds the flames for the next enemy. |
| Water + Water | Flood | A surge washes away temporary enemy buffs, such as a speed boost. |
| Ice + Ice | Deep Chill | Enemies stay slowed after they leave the crossing. |
| Lightning + Lightning | Overload | The crossing stores charge while empty and releases it into the next enemy that enters. |
| Earth + Earth | Stone Spikes | Stone spikes deal more damage to enemies that enter at higher speed. |
| Wind + Wind | Vortex | A swirl of air pulls nearby enemies toward the crossing and bunches them up. |
| Nature + Nature | Seed Pod | A rooted enemy drops a seed where it dies. The seed snares the next enemy to step there. |
| Light + Light | Spotlight | The mark stays active on the crossing, so every hit gets the weak-spot bonus there. |
