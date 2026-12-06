# Prism Ward

Before making any change, read [the Prism Ward design doc](prism_ward_design.md). It is the source of truth for gameplay, camera and board readability, beam placement and rotation, enemies, and elemental reactions. Use [the original brainstorm](alchemical_beam_td_brainstorm.md) for background. When the two documents disagree, follow the design doc.

For buildings and props, follow the [crystal-based art direction](prism_ward_style.md).

## Code and workflow

- [Game simulation](src/ward.js) contains the ward rules. [Board rendering](src/board.js) and [camera input](src/camera-input.js) handle the Three.js view. [Main entry point](src/main.js), [HTML](index.html), and [CSS](src/style.css) handle the browser UI and connect it to the game.
- Use `three-webgl-game` for Three.js runtime changes, `game-ui-frontend` for HUDs and menus, `game-playtest` for browser QA, and `threejs-postprocessing` for effects such as bloom and outlines.
- Run `npm run dev` for local playtesting and `npm run build` to verify code changes. For changes to the board or HUD, check that the enemy route, beam previews, and crossing markers stay readable during play.
- Commit each completed change after verifying it. Keep unrelated work out of the commit.

## Shared planner

For tracked work, read the [assistant workflow](../../project-planner/WORKFLOW.md) and [project task index](TASKS.md). Resume from the task's next action and record decisions, implementation progress, and verification in that task file.
