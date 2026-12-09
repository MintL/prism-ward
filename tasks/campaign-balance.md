# Playtest and balance the full campaign

Number: 16
Phase: Planning

## Outcome

A newcomer can learn from a loss, finish the campaign and explain when rotating a beam helped.

## Next action

After the levels are playable, select contrasting draft paths and recruit a first-time tester.

## Decisions

- The demo spans multiple levels with progression between them.
- Depends on Build the four campaign boards, Advance, replay and resume campaign levels, Teach controls and campaign objectives, Review board clarity and combat feedback.

## Implementation

- [ ] Play through with direct picks, veiled rewards and repeat upgrades. Record leaks, wave pacing, dead offers and difficulty jumps by level.
- [ ] Observe uncoached play, including the first rotation, Splitter break and transition to the next level.
- [ ] Adjust the smallest relevant wave or reward parameter and replay the failing scenario and adjacent levels.

## Verification

Record build, level, choices, observations and before/after outcomes. Demonstrate a complete fresh run and a successful retry following a loss.

### Furnace prototype pass

- [x] Start with Fire and Water only. Keep Ice and Earth in the reward pool. Replace the 52 damage entry blast with four 6.25 damage pulses over a full crossing. Keep the tall plume on entry and track damage separately for each enemy.
- [x] Tune the opening for a steam-only clear. Wave 1 has 19–25 HP. Each upgrade adds 6 beam DPS and 3 damage per pulse to steam powered by that crystal. Wave 2 introduces golems with less base HP to account for armor.
- Compared 100 seeded runs per setup at 60 simulation steps per second. With direct beam damage disabled, Steam cleared Wave 1 without a leak in every run. With beam damage restored, leaving the reward unused lost Wave 2 in every run. Upgrading Fire, upgrading Water or aiming the drafted third crystal east along the middle bridge each cleared Wave 2 with full core health in every run.
- In Chromium the opening inventory was empty and a 19 HP construct dropped to 12.75 and then 6.5 HP in the vapor. All 35 tests and the production build passed. Full campaign playtesting remains open.

### Steam scaling follow-up

- [x] Replaced fixed Steam damage with 1.5 times combined permanent beam DPS across four hits. Pressure contributes and Kiln heat stays local to the beam. The inspector reports the current four-hit total.
- Verified 25.5 base damage, 34.5 after one upgrade and 46.5 with one upgrade plus Pressure. Across 100 seeds per setup, steam alone cleared Wave 1, the unchanged pair lost Wave 2 and upgrading either starter or placing the drafted crystal along the bridge cleared Wave 2 without leaks. All 36 tests and the build passed.
