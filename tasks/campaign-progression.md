# Advance, replay and resume campaign levels

Phase: Planning

## Outcome

Winning opens the next level. Returning players can resume their ward or replay an unlocked level.

## Next action

After campaign scope is settled, write the transition table for first launch, win, loss, retry, advance and replay.

## Decisions

- The demo spans multiple levels with progression between them.
- Depends on Set the demo campaign scope, Load distinct wards from level definitions.

## Implementation

- [ ] Track campaign unlocks separately from the active run. Apply the agreed carryover rules.
- [ ] Start each level with fresh crystals, eight inventory cells and two opening picks. Implement level selection, next level and final completion.
- [ ] Version local saves, map valid single-yard saves to the intake and recover safely from interrupted or invalid data.

## Verification

Exercise every transition, including reload during a draft, mid-wave, after a loss and after the final win. Verify a replay cannot relock levels or duplicate a reward.
