<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## House rules for every change

Run `bun run check` after each change and before every commit. `bun run build` runs the rules too, so
a change that breaks one cannot be published. It takes a few seconds. The rules in
`eslint-rules/` come from bugs that really happened here: each message says what is wrong, why it
matters with the commit that fixed it, and what to write instead. Follow the message. Do not switch a
rule off to get past it; if a rule gives wrong advice, change the rule.

**Engines and views.** Code that moves things on every frame, presses buttons or scrolls the page is an
engine. It lives in a plain `.ts` file, knows nothing about React, and gives back a way to stop it.
Components stay declarative: they hold state, render it, and start or stop the engine in one effect.

| Engine | What it drives |
| --- | --- |
| `lib/scene.ts` | Every 3D scene: loading, pausing, sharpness, giving up politely |
| `components/lighthouse/lantern.ts` | The steered light and the stars |
| `components/harbour/pier.ts` | The ships and their names |
| `components/demos/player.ts` | "Play it for me" |
| `components/journey/trip.ts` | The guided trip through the page |
| `components/resume/sheet.ts` | Opening and closing the resume, and where the keyboard goes |

**Colours.** Use the shared variables in `:root` in `app/globals.css`. `bun run lint:fix` replaces a
hand-typed colour that matches, or nearly matches, one of them.

When the same kind of error keeps coming back in one file, do not patch it a third time. Ask whether
the code is in the wrong kind of file.

After a new bug, add a rule for it and a case to `eslint-rules/history.test.mjs`, then run
`bun run lint:proof`, which checks every rule against the real broken code from history.

**Resume.** The page shows words read from `public/assets/resume-new.pdf`. After changing the PDF, run
`bun run resume` (needs poppler). Do not edit `components/resume/resume.json` by hand.
