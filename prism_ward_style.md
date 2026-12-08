# Prism Ward art direction

Use the Fire tower as the reference for every building and prop. At board scale its silhouette is easy to draw from memory: a pointed crystal, a narrow metal collar and a squat dark foot. The crystal turns through the light in broad planes. Carry that clarity into the furnace yard. A tank should still look like a tank.

![Foundry buildings framing a daylight wave, with the vaulted intake beside the Fire crystal](docs/art/furnace-and-crystals.png)

## Shape and placement

Use one floor cell as the scale reference. One straight wall bay or corner tower fills one cell; adjoining bays form a wall, and gaps mark the road and firing lanes. A beam is half a cell wide. At the play camera a walking construct should read about a tile tall, with visible shoulders and feet even when the beam crosses its torso.

Start with the object's job and its footprint in whole square cells. Give it one dominant volume and a feature that explains its purpose from the high camera. Shape the roof and the side facing the road together. Clip corners, taper shoulders or bevel a lip deeply enough to catch light at the default zoom. Keep feet, fittings and overhangs inside the footprint.

Use a dark outer contour where the object meets the floor or another mass. On a crystal the thin ink shell does this. On machinery a projecting foot or a dark iron lip can draw the same edge. Judge its apparent weight against the nearby pedestal. A building-sized outline scaled in proportion to the building can swallow its facets.

## Material and light

| Role | Starting color | Application |
| --- | --- | --- |
| Silhouette | Ink `#141524` | Underside of a projecting rim or the outer edge of a prop |
| Weight | Pedestal slate `#2b3443` | Footings, sockets and deep joints |
| Metal | Nickel `#79919c` | Narrow collars and exposed edges. Use a darker, matte blue-grey for broad iron plates. |
| Energy | Fire `#ff973c`, Water `#67cce6`, core violet `#d8b8ff` | Crystals and their emitted light. A working firebox can borrow ember orange inside its opening. |

Use smooth vertex shading on every model, including crystals, constructs and foundry props. Bevel masonry and castings and weight the normals toward their broad faces so highlights stay at the edges. Give pipes continuous highlights around the barrel and a narrow turn at each rim. Keep crystal faces broad and polish the narrow strip along each ridge. Oxidized copper and fired brick can identify the foundry while staying muted beside an active crystal. Build the light source into the object. In the furnace study, dark clinker breaks up the glowing coal bed. A weak amber light catches the inner arch and grate, then falls away across the outer iron. Leave enough shadow in a recess to see how deep it is. The crystal spins and its beam carries the moving pulse.

## Applying it in the yard

| Asset | What should read first | Treatment |
| --- | --- | --- |
| Intake furnace, 3×1 | A bed of coals inside a load-bearing arch | Wedge-shaped blocks meet at a raised keystone. Sloped iron cheeks brace the vault. Copper straps wrap the castings and pick up a narrow highlight. The hearth supplies the warm light. |
| Wall bay and corner tower, 1×1 each | A continuous enclosure with clearly spaced joints | Join iron-capped bays edge to edge. Use taller octagonal towers at turns and gate ends. |
| Retort, 2×2 | A pressure vessel seated on a plinth | Cast feet lift the octagonal shell off its base. A bolted flange joins its halves. A bridge clamp spans the recessed hatch. |
| Core house, 3×2 | A protective housing behind the violet core | Copper straps wrap the sloped side piers. The vault shelters a split shutter set back above the steps, where it catches the core’s violet light. |
| Chimney, 1×1 | A hollow flue above the firing line | The brick shaft tapers between iron bands. A flared clay lip turns inward around a shaded throat. |
| Pipes and grates | Where material flows or heat escapes | Give a pipe a readable elbow or flange, and a grate a few open slots. |

## Reviewing a new asset

Place the asset beside a built tower at default zoom. Can you identify its job with the roof label covered? Can you see a lit face, a turning edge and a shaded face in daylight? Switch to night and check that the crystal, beam direction and crossing still catch your eye first. On a phone, simplify any detail that collapses into stripes. Play a wave past the asset and check the enemy silhouette and health bar against it.

The design document governs camera, route and combat readability. [Prism Ward design](prism_ward_design.md)
