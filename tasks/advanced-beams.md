# Implement Lightning and Light beams

Phase: Ready for implementation

## Outcome

Approved advanced crystals have distinct effects, direction cues and accurate inspector descriptions.

## Next action

Trace Fire and Water contact tracking in src/ward.js and identify the entry edge for a Lightning strike.

## Decisions

- The demo spans multiple levels with progression between them.
- Depends on Set the demo campaign scope.

## Implementation

- [ ] Implement Lightning damage once per beam entry, including a fresh entry after rotation.
- [ ] Implement Light marks consumed by the next damaging hit.
- [ ] Connect each selected element to crystals, preview, status cues, inspection and save/resume.

## Verification

Exercise entry, sustained contact, exit, re-entry and rotation with each selected beam. Verify a marked hit consumes its bonus exactly once.
