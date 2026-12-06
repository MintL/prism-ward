# Advance, replay and resume campaign levels

Number: 5
Phase: Planning

## Outcome

Winning opens the next level. Returning players can resume their ward or replay an unlocked level.

## Next action

Sketch the choices available after a win, after a loss and on returning to a saved campaign. Identify where the player sees a newly unlocked crystal.

## Decisions

- The demo spans multiple levels with progression between them.
- Depends on Set the demo campaign scope, Load distinct wards from level definitions.

## Proposed implementation

- [ ] Track campaign unlocks separately from the active run. Persist the highest unlocked level, learned crystal types and final completion. Award them once per first clear.
- [ ] Start each level with fresh crystals, eight inventory cells and two opening picks. Implement level selection, next level and final completion.
- [ ] Version local saves, map valid single-yard saves to the intake and recover safely from interrupted or invalid data.

## Verification

Exercise every transition, including reload during a draft, mid-wave, after a loss and after the final win. Verify a replay cannot relock levels or duplicate a reward.
