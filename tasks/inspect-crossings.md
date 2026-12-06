# Inspect an active beam crossing

Number: 19
Phase: Done

## Outcome

Let the player inspect a crossing to see the elemental reaction on that tile.

![Board sketch showing two beams meeting at a tile marked Plasma.](images/inspect-crossings.png)

## Decisions

- Keep reaction details available from the active intersection on the board.

## Verification

Historical completion confirmed from commit `1ac8459` and the crossing inspection handler in `src/main.js`.
