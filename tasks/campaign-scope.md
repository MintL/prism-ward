# Set the demo campaign scope

Phase: Done

## Outcome

A four-level campaign teaches players to build a ward and adapt its crossings to five different enemies.

## Decisions

- A victory opens the next level and expands crystal availability for later levels. Level inventory, individual crystals, cuts and upgrades reset at level start.
- Fire, Water, Ice, Earth, Lightning and Light ship with all 15 mixed and six matching reactions. The five enemies are Clay Construct, Stone Golem, Shieldbearer, Glass Splitter and Wraith.
- Wind, Nature and spendable research are deferred. The full-game design remains the reference for their effects.

## Implementation

- [x] Record Andreas’s choices and apply them to the indexed implementation cards.
- [x] Allocate all 21 reactions and define a working sequence for the four boards.
- [x] Trace progression, replay and the final win. The encounter order and unlock timing below are planning defaults for playtesting.

## Verification

Trace from a fresh profile using the proposed sequence. Win the Intake Yard with Fire and Water to open the Armor Yard and add Ice and Earth. Win the Armor Yard to open the Shield Gate and add Lightning. Win the Shield Gate to open the Core House and add Light. Defend the Core House to complete the demo. Losing allows a fresh attempt at the current level. Returning or replaying preserves earned access. The production playthrough is tracked in the release task.

## Prism Ward demo campaign

```text
Prism Ward demo campaign
1. How long should the campaign be? — C · Four levels — Give another threat and its counter a dedicated board.
2. What does a victory carry forward? — B · Level and crystal unlocks — Later levels offer crystals learned through earlier wins.
3. Which combat roster should ship? — B · Six elements and all enemies — Add Lightning and Light to teach Grounding and Flash Reveal. Include all pairs among the six.
```
