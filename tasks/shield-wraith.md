# Expose Shieldbearers and Wraiths

Number: 8
Phase: Planning

## Outcome

The player can read enemy facing and solidity and use crossings or flanks to create a damage window.

## Next action

Describe how the player will recognize a blocked hit and a Wraith becoming vulnerable. Identify what each cue needs to show at the play camera.

## Decisions

- The demo spans multiple levels with progression between them.
- Depends on Set the demo campaign scope.

## Proposed implementation

- [ ] Make the shield follow the bearer through bends and block head-on beams. Expose side and rear hits.
- [ ] Give Wraiths a short solid interval on any active crossing with a readable transition back.
- [ ] Wire Grounding and Flash Reveal to their reaction handlers when available. Preserve timers on reload.

## Verification

Test all four beam directions and a moving target rounding the bend. Follow a Wraith out of a crossing and verify its ordinary and extended vulnerability windows.
