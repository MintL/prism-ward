# Advance, replay and resume campaign levels

Phase: Decided

## Outcome

Winning opens the next level. Returning players can resume their ward or replay an unlocked level.

## Next action

Using the four-level sequence in campaign-scope.md, write the transition table for first launch, win, loss, retry, advance and replay.

## Decisions

- The demo spans multiple levels with progression between them.
- Depends on Set the demo campaign scope, Load distinct wards from level definitions.

## Implementation

- [ ] Track campaign unlocks separately from the active run. Persist the highest unlocked level, learned crystal types and final completion. Award them once per first clear.
- [ ] Start each level with fresh crystals, eight inventory cells and two opening picks. Implement level selection, next level and final completion.
- [ ] Version local saves, map valid single-yard saves to the intake and recover safely from interrupted or invalid data.

## Verification

Exercise every transition, including reload during a draft, mid-wave, after a loss and after the final win. Verify a replay cannot relock levels or duplicate a reward.
