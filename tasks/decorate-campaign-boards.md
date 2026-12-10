# Decorate the four campaign boards

Number: 20
Phase: Planning

## Outcome

Each board has scenery that makes its location recognizable from the play camera and keeps the road, pedestals and beam crossings easy to see.

## Next action

Once a [gameplay layout](campaign-levels.md) is accepted, sketch the scenery around its road and firing lanes. For the foundry intake, use the furnace, utility trench and core house to show where enemies enter and where they are headed.

## Decisions

- Follow the [crystal-based art direction](../prism_ward_style.md) for buildings, machinery, materials and prop footprints.

## Open questions

- Which magical setting should guide the furnace art? Compare [Ember Vault](../docs/art/magic/ember-vault.png), [Amethyst Cloister](../docs/art/magic/amethyst-cloister.png) and [Moonwell](../docs/art/magic/moonwell.png).
- Which landmarks give the other three boards their own identity, and which foundry assets can they share?

## Implementation

- [ ] Choose landmarks and mark their footprints on each accepted layout.
- [ ] Place scenery on each [playable board](build-campaign-levels.md), keeping tall props clear of combat lanes.

## Verification

Reviewed three static studies at 1536 × 1024 with the game's Wave 5 HUD and Magma inspector. The road, both beam sources and the molten pool remain visible in all three. Moonwell's background gems resemble active towers. Try plain cyan runestones in their place if that direction moves forward.

Play a wave on each decorated board at default zoom in daylight and at night. Check that enemies stay visible around bends and that beam previews and active crossing markers remain readable. Record any follow-up in the [board clarity review](board-readability.md).
