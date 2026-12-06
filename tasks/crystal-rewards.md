# Offer the right crystals in each level

Phase: Decided

## Outcome

Opening choices stay familiar and later rewards let players build the combinations introduced in that level.

## Next action

Use the working unlock sequence in campaign-scope.md to place counter offers before each teaching encounter.

## Decisions

- The demo spans multiple levels with progression between them.
- Depends on Set the demo campaign scope, Load distinct wards from level definitions.

## Implementation

- [ ] Configure level-aware post-wave pools and verify locked crystals cannot appear in a draft. Keep Fire, Water and veiled as opening choices. Preserve the two opening picks and the three post-wave choices.
- [ ] Exercise repeat damage upgrades and the existing Fire and Water cuts on loose, socketed and relocated crystals.
- [ ] Handle full inventory and lack of eligible cut targets. Keep labels and saved offers consistent with the pool.

## Verification

Play through each unlock and retry. Check that the player can obtain the intended counter before its teaching encounter and that reload preserves the offer.
