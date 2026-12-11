# Offer the right crystals in each level

Number: 2
Phase: Planning

## Outcome

Opening choices stay familiar and later rewards let players build the combinations introduced in that level.

## Next action

Review the [expanded progression choices](interviews/crystal-rewards/progression-options.html) to settle reward cadence, shop spending, cut identity, element availability and additional reward types. Then, during level design, identify when each crystal becomes available and which encounters rely on a particular offer. Record the agreed unlock schedule in the level briefs before configuring rewards.

## Decisions

- The demo spans multiple levels with progression between them.
- Depends on Set the demo campaign scope, Load distinct wards from level definitions.

## Implementation

- [x] Allow pedestal and inventory selection for upgrades and cuts. Outline eligible crystals, keep the shelf intact and show one before-and-after beam DPS row before applying a reward.

- [ ] Configure level-aware post-wave pools and verify locked crystals cannot appear in a draft. Keep Fire, Water and veiled as opening choices. Preserve the two opening picks and the three post-wave choices.
- [ ] Exercise repeat damage upgrades and the existing Fire and Water cuts on loose, socketed and relocated crystals.
- [ ] Handle full inventory and lack of eligible cut targets. Keep labels and saved offers consistent with the pool.

## Verification

The furnace browser check used a saved wave reward offer. Touch selection, cancellation, reload before confirmation, Pressure on Water and mouse selection of Fire passed. The preview showed 10 → 16 for Fire and 7 → 15 for Pressure. The build and all 37 tests passed.

Play through each unlock and retry. Check that the player can obtain the intended counter before its teaching encounter and that reload preserves the offer.
