# Make between-level research playable if selected

Phase: Planning

## Outcome

If persistent research is selected, players can spend earned knowledge between levels and see the purchased effect in the next ward.

## Next action

Deferred beyond the four-level demo by the campaign scope decision. Revisit during full-game planning.

## Decisions

- The existing research tree in src/research.js is a preview. Its displayed costs and bonuses are provisional.

## Implementation

- [ ] Choose the demo nodes and map each one to a visible change in combat or drafting.
- [ ] Define victory awards, replay eligibility, prerequisites and costs. Apply each earned award and purchase once across retries and reloads.
- [ ] Wire available nodes into the between-level flow, persist the ledger with campaign progress and apply purchased effects when starting a ward.

## Verification

Win a level, buy an eligible node and observe its effect in the next level. Reload before and after purchase. Check balances, prerequisites, replay awards and fresh crystal inventory.
