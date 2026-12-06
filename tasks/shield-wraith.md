# Expose Shieldbearers and Wraiths

Phase: Planning

## Outcome

The player can read enemy facing and solidity and use crossings or flanks to create a damage window.

## Next action

Confirm their teaching levels and trace incoming beam direction and crossing entry.

## Decisions

- The demo spans multiple levels with progression between them.
- Depends on Set the demo campaign scope.

## Implementation

- [ ] Make the shield follow the bearer through bends and block head-on beams. Expose side and rear hits.
- [ ] Give Wraiths a short solid interval on any active crossing with a readable transition back.
- [ ] Wire Grounding and Flash Reveal to their reaction handlers when available. Preserve timers on reload.

## Verification

Test all four beam directions and a moving target rounding the bend. Follow a Wraith out of a crossing and verify its ordinary and extended vulnerability windows.
