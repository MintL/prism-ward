# Load distinct wards from level definitions

Phase: Ready for implementation

## Outcome

The intake yard and subsequent maps can share one simulation and renderer with different roads, pedestals, scenery and waves.

## Next action

Trace the global bounds, route, sites and wave table in src/ward.js through src/board.js, src/foundry.js and src/main.js.

## Decisions

- The demo spans multiple levels with progression between them.

## Implementation

- [ ] Extract the current yard as the default level and preserve its existing entry points.
- [ ] Derive movement paths, beam limits, crossing previews, models and hit targets from the selected level.
- [ ] Validate continuous roads and unique pedestal rows and columns. Exercise a second layout with different bounds and wave count.

## Verification

Run node --test and npm run build. In the yard and a second layout, follow a pack to the core and compare preview cells with actual beam coverage.
