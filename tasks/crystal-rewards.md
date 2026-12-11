# Offer the right crystals in each level

Number: 2
Phase: Planning

## Outcome

Players collect fragments from defeated constructs and can save it across waves within a level. An optional shop offers a limited crystal selection so players have a reason to try unfamiliar combinations.

## Next action

Review the provisional one-fragment yield per defeated construct and set prices for the first shop playtest.

## Decisions

- Each kill drops pieces of the defeated enemy. They fall to the ground, settle for a few seconds, then lift, swirl and fade. Credit their fragments automatically when that group finishes its animation. Each group pays once.
- The shop is closed during combat. After the wave clears, wait for every outstanding fragment animation to finish and credit the final payout before enabling Shop and Start wave together. This applies to both the Start wave button and its Space shortcut. Show a prominent Shop button when the shop becomes available. The shop stays closed until the player activates the button. Start wave remains a separate action and players can continue without visiting.
- Use one shared fragment balance. Show the spendable count in a row labeled **Fragments** directly beneath core health inside the same panel. Unspent fragments carry forward so players can make several purchases in a later visit.
- The starting shop design offers one copy of one crystal per wave, drawn from the level’s unlocked elements. A purchase exhausts that stock. An unbought offer expires when the next wave starts. Draw fresh stock for the next visit.
- Offer repeatable damage upgrades and one lasting, placement-specific cut per eligible crystal. Players can buy improvements alongside the offered crystal if they can afford them.
- Design teaching encounters to work across legal crystal offers. The campaign spans multiple levels and depends on the campaign scope and level definitions.
- Retain the pedestal reach engraving as a candidate for a later reward playtest. Preview the extended endpoint and keep the engraving on its pedestal after a swap.

## Interview answers

[Expanded progression choices](interviews/crystal-rewards/progression-options.html)

Earlier free-pick exploration, superseded by the shop discussion for post-wave rewards. Player response: `1A 2E 3A 4C 5A`

- How should the player acquire improvements? A · Pick a free reward
- When should progression interrupt play? E · Neither
- What should a cut do that an upgrade cannot? A · Specialize one crystal
- How predictable should new element offers be? C · Draw from the unlocked pool
- Which new reward would you most like to try alongside crystals, upgrades and cuts? A · Engrave a pedestal

## Open questions

- What yields and prices let saving pay for a crystal and an improvement together? Check affordability after leaks as well as clean clears.
- Should saved fragments earn interest? Carryover and the ability to buy several upgrades already give saving value.

## Implementation

- [x] Allow pedestal and inventory selection for upgrades and cuts. Outline eligible crystals, keep the shelf intact and show one before-and-after beam DPS row before applying a reward.
- [x] Add the Fragments counter beneath core health on desktop and compact layouts. Add enemy fragment drops and track pending payouts separately from spendable fragments. Handle overlapping kills, pause, fast-forward and reduced motion.
- [ ] Replace the compulsory post-wave draft with the optional shop. Gate shop entry and all next-wave controls on wave clear, completion of every fragment fade and credit of all pending fragments. Keep level opening choices separate.
- [ ] Implement level-aware stock, purchases and carryover. Handle full pedestals, insufficient funds and ineligible cut targets. Keep purchases attached to their crystals when moved.
- [ ] Preserve the balance, pending payouts, purchases and current offer on save and resume. Reconcile fragments with wave checkpoints so restarting cannot duplicate earnings.

## Verification

The earlier furnace browser check covered the draft and targeting UI. Touch selection, cancellation, reload before confirmation, Pressure on Water and mouse selection of Fire passed. The preview showed 10 → 16 for Fire and 7 → 15 for Pressure. The build and all 37 tests passed at that stage.

Fragment implementation verified on desktop and compact phone layouts. The browser check covered falling and rising pieces, delayed HUD credit, fast-forward and reduced motion. The wave preview showed only present types on waves 1, 2 and 4. The build and all 56 tests passed, including resuming pending final payouts.

For the shop playtest, finish a wave with staggered kills. On desktop and compact layouts, check that the Fragments count sits below core health and increases exactly once as each group finishes fading. Try opening the shop during combat, after the last kill and after the last fade. During the last fade, try the Start wave button and Space. Verify that neither starts or queues a wave. Once the final fragments are in the balance, verify that Shop and Start wave become available together and the board stays in view. Activate the button and check that the final payout is available to spend. Skip a visit, then buy a crystal and multiple improvements from saved funds. Verify stock expiry, reload and restart, including during pending payouts.
