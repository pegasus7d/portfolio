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
| `components/lighthouse/flight.ts` | The opening: the camera, and what is visible at each place of the scroll |
| `components/lighthouse/flat.ts` | The flat lighthouse for weak devices |
| `components/harbour/pier.ts` | The ships and their names |
| `components/demos/player.ts` | "Play it for me" |
| `components/journey/trip.ts` | The guided trip through the page |
| `components/resume/sheet.ts` | Opening and closing the resume, and where the keyboard goes |
| `components/play/glide.ts` | The boat sailing from port to port |

An engine may use types from React, but not React itself, Framer Motion or a component. A `.ts` file
that uses React is a hook: name it `use….ts`. A component may not have a loop that asks for the next frame.

**What starts must stop.** Keep every timer, observer and listener in a variable or a ref, and undo that
same one in the function the effect returns. This is also true for a timer that starts in a click handler.
Every 3D scene ends with `clear(scene)` and then `renderer.dispose()`.

**Scroll scenes.** What is visible follows from where the page is. An animation that holds on to elements goes on
moving the old ones after React has swapped them. Write numbers on the section and let the styles read them, like
`components/lighthouse/flight.ts` and `components/sections/hero.css`. In such a number write `visible`, never
`inherit`: that word empties a CSS variable. In development a live edit does not start effects with a `[]` list again.

**Server and browser.** A file with `"use client"` may not reach `lib/content.ts` or `lib/graph.ts`, not even
through another file. Read the data in a page or a server section and pass it down.

**Styles.** Import the style file of every class you use, in the file that uses it. Give each `<img>` its real
`width` and `height`, and each `<video>` a `preload`.

**Links and words.** Link to a section as `/#about`, never `#about`. The words in `content/` are checked too.
Write "Select" or "Pick", not "Click" or "Hover".

**One set of names.** Every colour, text size, corner, space, time, layer and shadow is defined once, in
`app/globals.css`. A style file writes the variable, and a component writes the class with the same word:
`var(--panel)` is `bg-panel`, `var(--spacing-4)` is `p-4`, `var(--radius-card)` is `rounded-card`. There are three layers,
and no more: the scale, names by use, and a component's own variables where it really has a setting.

```css
/* Good */
.note { padding: var(--spacing-4); border-radius: var(--radius-box); color: var(--text-soft); font-size: var(--text-sm); line-height: var(--text-sm--line-height); }
/* Bad: nothing here follows when the site changes */
.note { padding: 16px; border-radius: 12px; color: rgba(235, 235, 245, .8); font-size: 14px; }
```

By hand is right for 0, 1px lines, percentages, widths and heights, loops, waits, and a negative margin that centres
something. A part of a colour is `color-mix(in srgb, var(--gold) 30%, transparent)`. Another value in a drawing needs a reason
above it: `/* by hand: the paint of the lighthouse */`. Media queries cannot read variables: use 360, 640, 768, 1024 or
1280, and one less for `max-width`. `bun run lint:fix` writes the names for you.

When the same kind of error keeps coming back in one file, do not patch it a third time. Ask whether
the code is in the wrong kind of file.

To take back one step of a big style change, run `node scripts/take-back.mjs <commit>`. `git revert` works line by line, and
our style files have several rules on one line.

After a new bug, add a rule for it and a case to `eslint-rules/history.test.mjs`, then run
`bun run lint:proof`. It checks every rule against broken code, most of it real code from history, and
against good code that must stay quiet. A rule without a case fails.

**Resume.** The page shows words read from `public/assets/resume-new.pdf`. After changing the PDF, run
`bun run resume` (needs poppler). Do not edit `components/resume/resume.json` by hand.
