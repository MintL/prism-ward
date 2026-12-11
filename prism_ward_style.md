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

## In-game HUD

Keep the road, beam endpoints and crossings visible. Put persistent information along the top edge and open the inspector only when the player selects a crystal, inspects a crossing or needs to choose a reward target. The screenshot above illustrates the foundry. Use the examples below for the current interface.

![Desktop HUD with Fire selected, the health bar aligned above the inspector, and wave controls at the top center](docs/art/hud-desktop.png)

### Placement and hierarchy

- **Top left.** Pair the rose heart with a horizontal health meter and a tabular value such as `15/15`. Place an amber shard icon beneath the heart and align the Fragments count with the health value above. Use the interface sans serif with tabular digits for this row. On narrow phones the icon and count share the row with a screen-reader label. Leave out the logo, score, Essence, Skills and visible icon captions. Keep the meter and inspector aligned by sharing `--inspector-width`.
- **Top center.** Lead with the wave number. A single vertical rule separates it from the Normal, Armored and Fast icons. Show only types present in the wave, with their total counts. Keep names available on hover and to screen readers.
- **Wave controls.** Place the primary button and square fast-forward toggle beside the wave panel. Keep the primary button’s width steady as its action changes. Use faceted symbols for play, pause and fast-forward. A dark face means normal speed. A copper face and `aria-pressed="true"` indicate 2× speed. Keep the F shortcut in the tooltip.
- **Top right.** Place Fullscreen and Game menu here. The menu holds Restart wave, day/night lighting, wave selection and New game. Use two columns on short landscape screens.
- **Inspector.** Use the same card layout for crystals and reactions. Lead with the name, center the portrait in its frame and place the effect text below. Show a sharpened crystal’s cut effect on a separate line below the beam description. Prefix the effect with the cut name and a colon in the card’s gold emphasis color. Crystal cards add one Damage per second meter on a scale shared by all four elements, including unowned base crystals and owned upgrades and cuts below the text, followed by the available actions. After the DPS total, show any permanent increase over base as `(+X)`. For a crossing, use a reaction card with the name and recipe above a fused two-color crystal portrait. Describe the effect and timing in short rules text with the important numbers emphasized. Use the compact gem on small screens. Hide the idle panel while preserving the camera inset so selecting a crystal keeps the road still.

### Shared HUD components

Use the classes in [the stylesheet](src/style.css) for both the board and its dialogs. Keep sizing and placement in the surrounding layout. Add line symbols to [HUD artwork](src/hud-art.js) and use `data-icon` in the markup.

- Use `hud-panel` for the shared slate surface and `hud-title` for Georgia headings.
- Use `hud-button` for secondary actions. Add `hud-primary` for the main action or `hud-icon` for a square button with an accessible name. Pressed toggles and the current wave use the copper face through `aria-pressed` and `aria-current`.
- Use `hud-meter` for life and stats. Set `--fill` to change the value color.

### Surfaces, type and color

| Element | Treatment |
| --- | --- |
| Panels | Use a flat slate face `#13212e` and a single 1 px copper border `#ae8054`. Keep all four corners square. Omit bevels, inset rims and highlights along the top edge. Use thin internal rules to separate groups. |
| Button bevel | Clip the upper-left and lower-right corners by 7 px. Give the button a copper rim and a dark inset `#513221` around its flat face. |
| Primary and selected actions | Use a copper face `#e4ad76`, light border `#ffc889` and bold dark text. Lighten on hover, darken on press and keep a visible keyboard focus outline. |
| Secondary actions | Use mint `#a2e3d3` text and line icons on dark blue-grey. Pair Move, Aim and Cancel with their verbs. |
| Meters | Set the fill inside a near-black track `#090e13` with a 1 px bronze edge and 2 px inset. Use rose `#ed7880` for life and mint `#5ad8b7` for crystal stats. |
| Typography | Use the wave title’s Georgia face (`--display-font`) for headings, crystal and reaction names, and numeric readouts. Match desktop inspector names to the 20 px wave title. Use tabular digits for health, enemy counts, stats and wave choices. Keep action labels and explanatory text in Avenir Next. |

### Compact layouts

At 960 × 580 px and above, dock the inspector on the left. Its base width is `clamp(282px, 24vw, 334px)`. Scale the health bar, wave group, view controls, game menu and inspector together as the viewport grows beyond 1300 × 700 px. Use half the proportional increase in the limiting dimension, capped at 1.5× total scale. Below 960 px wide or 580 px tall, move the inspector to the bottom, replace the portrait with a small gem and keep actions beside the details. Respect the device’s safe areas.

Keep health, wave information, playback and view controls on one row. Center the wave group when space permits. Let the health meter shrink while keeping the heart, life total and enemy counts visible. Below 650 px wide, show the primary action as an icon with its accessible label. Below 560 px, shorten the visible wave title to a fraction such as `10/10`. Keep the full title available to screen readers.

<img src="docs/art/hud-phone.png" width="290" alt="Phone layout with Fire selected in the bottom inspector and 2× speed enabled">

### Checking a change

Check tall split views, square windows, short landscape windows and ultrawide desktops. Resize across 960 px wide and 580 px tall with a crystal selected. Check that the crossing stays at a similar scale as the inspector changes sides. Preview an aim, cancel it and start a wave. Check the road edges, moving enemies, beam tips and crossing in both lighting modes. Try the longest wave label, a damaged core and both speed states. Watch for shifting controls or a camera jump when the inspector opens.

Use [the stylesheet](src/style.css) for dimensions and states, [HUD artwork](src/hud-art.js) for symbols and [the design document](prism_ward_design.md) for gameplay rules.
