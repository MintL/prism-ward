# Implement Lightning and Light beams

Number: 6
Phase: Planning

## Outcome

Approved advanced crystals have distinct effects, direction cues and accurate inspector descriptions.

## Next action

Sketch what the player sees when Lightning strikes and when a hit consumes a Light mark. Choose a first encounter for testing those cues.

## Decisions

- The demo spans multiple levels with progression between them.
- Depends on Set the demo campaign scope.

## Proposed implementation

- [ ] Implement Lightning damage once per beam entry, including a fresh entry after rotation.
- [ ] Implement Light marks consumed by the next damaging hit.
- [ ] Connect each selected element to crystals, preview, status cues, inspection and save/resume.

## Verification

Exercise entry, sustained contact, exit, re-entry and rotation with each selected beam. Verify a marked hit consumes its bonus exactly once.
