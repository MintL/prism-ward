# Verify and package the browser demo

Number: 17
Phase: Planning

## Outcome

A tester can open the production demo, complete the campaign, reload progress and start again.

## Next action

When the campaign playtest passes, identify the release revision and intended handoff location.

## Decisions

- The demo spans multiple levels with progression between them.
- Depends on Playtest and balance the full campaign.

## Implementation

- [ ] Run node --test and npm run build. Serve the built assets using npm run preview and check asset paths and console errors.
- [ ] Audit the six existing mixed crossings, five Lightning pairs, four other Light pairs and six matching pairs against the design table. Verify all five enemies appear in the four-level run.
- [ ] Smoke-test fresh launch, legacy save, win, loss, replay and final completion in desktop and touch layouts. Check the WebGL fallback.
- [ ] Record build and launch instructions, tested environments, known issues and the verified artifact or approved release location.

## Verification

The current playtest is in the private GitHub repository `MintL/prism-ward`. All 56 tests passed locally and the production build resolved its entry assets under `/prism-ward/`. The Pages workflow builds from `main` and publishes `dist`. GitHub rejected Pages activation on the current account plan (HTTP 422). Once private-repository Pages is available, select GitHub Actions in the repository’s Pages settings, run Publish Prism Ward on `main`, and verify the live game.

Open the packaged build in a clean browser profile and finish the final level through normal play. Reopen the build and verify unlocks, replay and progress recovery.
