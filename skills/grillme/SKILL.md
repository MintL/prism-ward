---
name: grillme
description: Run a visual decision interview before a build. Use when the user asks for /grillme, an illustrated questionnaire, or a clickable page to compare design alternatives and return their picks.
---

# Grill me

Use the topic after `/grillme` or `$grillme`, or the proposal already under discussion. If there is no topic, ask what the user wants to design or decide.

Read the relevant brief first. Treat established constraints and decisions as givens. Ask about choices whose answers would actually change the result. For a broad topic, aim for roughly 8–12 distinct questions in the first round, fewer for a narrow decision. Start with intent and the user's experience, then cover concrete behavior, appearance, tradeoffs and what success looks like. Save questions that depend on an earlier answer for a follow-up round.

Offer two to four credible alternatives per question. Give each a short name and a sentence describing its consequence. Draw or source a distinct picture for **every** alternative. Use matched views, scale and level of finish so the difference is easy to spot. For behavior, illustrate a before/after sequence or storyboard. For abstract tradeoffs, show a concrete example or diagram. For aesthetic decisions, use visuals faithful enough to judge the actual style. A letter, decorative icon or repeated stock image is insufficient.

Prepare local pictures and a UTF-8 JSON file using this shape (repeat the option and question objects):
```json
{"title":"Topic or decision","questions":[{"prompt":"Which arrangement fits?","options":[{"label":"Side by side","detail":"Both people can see the same surface.","image":"pictures/paired.svg","alt":"Two seats along the long edge of a table."}]}]}
```
Image paths are relative to the JSON file. Run `python3 <skill-directory>/scripts/render.py input.json output.html` to embed the pictures and produce a portable page. Inspect the rendered illustrations, option labels and mobile layout before sharing. Reuse the project’s existing dev-server port when available. For Vite, register `grillmeSession(pageFile)` from `scripts/vite-session.mjs` as a dev plugin, keeping the project’s other plugins. Link to `/grillme/` on the existing origin. The server logs the SQLite archive path. For a standalone interview on a shared computer, start a local session with `python3 <skill-directory>/scripts/session.py output.html <session-directory>`. Keep the process running. Share its printed URL and retain the printed database path. Hosted interviews autosave choices and notes into a SQLite draft as the user edits. Invite them to say “done” in chat when ready. Each browser maintains its own draft for the questionnaire. **Save a separate snapshot** preserves an additional version on request. Older generated pages may still require the Share button. Both servers use the same local archive. Run `python3 <skill-directory>/scripts/storage.py list` to find submissions by title and page path, then `show ID` with that script to read the chosen brief. For a separate archive set `GRILLME_DB` to a persistent absolute file path in both server and reader environments. For a portable interview, link the standalone HTML and invite the user to attach the downloaded answer file, paste its answer brief, or reply with picks such as “1B, 2A.” The page also accepts custom notes. Keep the underlying build pending while the user is choosing.

When picks arrive, map letters back to their full meanings. Preserve custom answers and distinguish open decisions from settled ones. If a choice raises a consequential new question, send a smaller illustrated round. Otherwise summarize the agreed brief and proceed if the user requested the build.
