# Offer the right crystals in each level

Number: 2
Phase: Planning

## Outcome

Opening choices stay familiar and later rewards let players build the combinations introduced in that level.

## Next action

Ask the player what should trigger a free reward. Then use the agreed cadence and each level’s unlocked pool to plan encounters.

## Decisions

- The demo spans multiple levels with progression between them.
- Depends on Set the demo campaign scope, Load distinct wards from level definitions.

- At each reward opportunity, offer a free pick. Damage upgrades can repeat. Each crystal can take one lasting cut that favors a particular placement.
- Draw element offers from the level’s unlocked pool. Design teaching encounters to work with any legal reward history.
- Explore a pedestal engraving that extends beam reach. The engraving stays with the pedestal after swaps. Preview the new endpoint before committing.

## Interview answers

[Expanded progression choices](interviews/crystal-rewards/progression-options.html)

Player response: `1A 2E 3A 4C 5A`

- How should the player acquire improvements? A · Pick a free reward
- When should progression interrupt play? E · Neither
- What should a cut do that an upgrade cannot? A · Specialize one crystal
- How predictable should new element offers be? C · Draw from the unlocked pool
- Which new reward would you most like to try alongside crystals, upgrades and cuts? A · Engrave a pedestal

## Open questions

- What should trigger the reward choice? The player selected Neither for timing and supplied no timing rule in the chat response.

## Implementation

- [x] Allow pedestal and inventory selection for upgrades and cuts. Outline eligible crystals, keep the shelf intact and show one before-and-after beam DPS row before applying a reward.

- [ ] Configure level-aware post-wave pools and verify locked crystals cannot appear in a draft. Keep Fire, Water and veiled as opening choices. Preserve the two opening picks and the three post-wave choices.
- [ ] Exercise repeat damage upgrades and the existing Fire and Water cuts on loose, socketed and relocated crystals.
- [ ] Handle full inventory and lack of eligible cut targets. Keep labels and saved offers consistent with the pool.

## Verification

The furnace browser check used a saved wave reward offer. Touch selection, cancellation, reload before confirmation, Pressure on Water and mouse selection of Fire passed. The preview showed 10 → 16 for Fire and 7 → 15 for Pressure. The build and all 37 tests passed.

Play through each unlock and retry. Check that teaching encounters can be cleared across legal reward histories and that reload preserves the offer.
