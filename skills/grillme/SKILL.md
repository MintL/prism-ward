---
name: grillme
description: Run a visual decision interview before a build. Use for /grillme, an illustrated questionnaire, or a clickable comparison of design alternatives with saved picks.
---

# Grill me

## Read before asking

Start from the topic in the request or the current proposal. Inspect the actual implementation through its normal entry points, applicable design documents, project instructions, existing task file, and prior decisions. Distinguish current behavior from planned behavior. In chat, **tell the user what is already settled**, with concrete file references, before presenting any questions. If the necessary sources cannot be accessed, identify the missing source and request access. Look up code and rules yourself. For a genuinely new project, report what exists and use the user's brief as the baseline.

## Ask what remains

Only ask for user decisions whose answers would change the build or the experience. Explain the consequence of each alternative. Include all independent open decisions on one clickable page, with no question-count target or cap. If an answer creates a genuinely new dependency, ask about it after reading the picks. If the sources settle everything, say so and skip the questionnaire.

For every question, mark one recommendation and give the project-specific reason. Leave the radios unselected. Offer as many distinct alternatives as the decision warrants. Every alternative gets its own picture. Use a matched screenshot or SVG mock-up for appearance and a GIF or storyboard for motion. For a game visual, measure its on-screen footprint at normal play zoom in CSS pixels. Crop comparable views with the same surroundings, camera and lighting, then supply the crop's display width in CSS pixels. For a high-DPI screenshot, divide the captured width by its device pixel ratio. The object inside the crop must occupy the same space it occupies in play. Inspect the actual rendered page at desktop and phone sizes. Each question also gets a lettered Neither and free-form notes.

## Deliver the interview

Prepare local pictures and UTF-8 JSON. For example, a question comparing a ring and arrow uses this structure (dimensions below are illustrative):
```json
{"title":"Flanking cue","settled":["Flanking already triggers on side hits."],"questions":[
  {"prompt":"Which cue should appear on a side hit?","recommended":"B",
   "reason":"The arrow also shows which side was hit.",
   "options":[
    {"label":"Ring","detail":"A ring appears under the target.","image":"ring.png","alt":"Ring below the target","width":120},
    {"label":"Arrow","detail":"An arrow points to the exposed side.","image":"arrow.gif","alt":"Arrow at the exposed flank","width":120}
   ]}
]}
```
Supply a measured width for visual game decisions. For abstract decisions, illustrate the concrete consequence. The renderer adds Neither with its own illustration and a notes box. Set an optional question-level `neither` object with `image`, `alt`, and optionally `width` to illustrate a more useful baseline. Resolve images relative to the JSON. Run `python3 <skill>/scripts/render.py input.json output.html`.

Prefer the existing dev-server port. For Vite, add `grillmeSession(pageFile)` from `scripts/vite-session.mjs` to the project’s plugins and link to `/grillme/`. Alternatively run `python3 <skill>/scripts/session.py output.html <session-directory>` and share its printed URL. Hosted pages autosave to the local SQLite archive. Use a distinct page filename per interview to identify its records. Portable HTML also supports exporting the brief and copying picks such as `1B 2E 3A`. Compact codes omit unanswered questions and notes, so retrieve notes from the database or the exported brief when using the backup.

Once the page is delivered, stop and wait for the user to indicate they have answered. An autosave, partial selection, or recommendation is not approval to build.

## Read back and record

When the user returns, run `python3 <skill>/scripts/storage.py list` and match the submission by title and page path. Read it with `show ID`. Use the same `GRILLME_DB` as the server if configured. Resolve conflicts between pasted codes and saved answers with the user. Preserve Neither, notes-only answers and open decisions.

Use the project's existing task file for this work. If it has none, create a clearly named task file alongside its project planning documents. Run `python3 <skill>/scripts/storage.py record ID path/to/task.md` to append the questions, selected letters, exact option wording and unedited notes. For a portable interview, transcribe from the exported brief or map pasted codes against that exact page, preserving the user's text verbatim. Read the resulting task file and summarize the decisions in chat. Ask only about remaining consequential gaps. Begin implementation only once the user has answered and requested the build.

## Shared project planner

For a planner URL, named tracked task, or tracked work in the current project, read `~/dev/project-planner/WORKFLOW.md` and use its resolve, attach, and record commands. A request copied from **Start Grillme** contains the task URL. Resolve it before preparing questions and use that record's prior decisions and open questions. With multiple plausible tasks, ask which one. Attach the rendered HTML and share the returned interview URL. After the user reports answering, match the saved source to the attached interview and record it through the planner. Update the task summary and remaining questions. For projects outside the planner, use the standalone workflow above.
