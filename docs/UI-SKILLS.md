# UI skills

Which AI design skills are used on [debayan.vercel.app](https://debayan.vercel.app), what each one does, and how changes are checked.
Update this file whenever a skill is added, dropped or used in a new way.

## Skills used on the site (23)

| # | Skill | What it did | From |
|---|---|---|---|
| 1 | `stageshow` | Product demos with a clicking cursor | [benjitaylor/skills](https://github.com/benjitaylor/skills) |
| 2 | `cinematic-scroll-websites` | AI Video Studio scroll story | [Motionsites-AI/cinematic-scroll](https://github.com/Motionsites-AI/cinematic-scroll) |
| 3 | `animated-svg` | "How it works" diagrams | [omkamal/animated-diagrams-skill](https://github.com/omkamal/animated-diagrams-skill) |
| 4 | `apple-design-glass` | Fonts, colours, spacing, glass | [bowen31337/apple-design](https://github.com/bowen31337/apple-design) (no license) |
| 5 | `glassmorphism` | Night glass, the material of every box: tint, rim, light edge, solid version | [iart-ai/web-animation-skills](https://github.com/iart-ai/web-animation-skills) |
| 6 | `emil-design-eng` | When to animate, and how fast | [emilkowalski/skills](https://github.com/emilkowalski/skills) |
| 7 | `choreograph` | The order things appear in | emilkowalski/skills |
| 8 | `improve-animations` | Removed movement that was not needed | emilkowalski/skills |
| 9 | `mobile-native` | Better fit on phones | emilkowalski/skills |
| 10 | `micro-interaction` | Button presses, small details | iart-ai/web-animation-skills |
| 11 | `page-transition-animation` | Titles gliding into project pages | iart-ai/web-animation-skills |
| 12 | `60fps-animation` | Smooth movement | iart-ai/web-animation-skills |
| 13 | `accessible-animation` | Respects reduced motion | iart-ai/web-animation-skills |
| 14 | `gsap-scrolltrigger` | Animation tied to scrolling | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) |
| 15 | `gsap-react` | Runs GSAP safely in React | greensock/gsap-skills |
| 16 | `taste-copywriting` | Plain, natural wording | [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) |
| 17 | `agentation-self-driving` | Pins design notes on the page | [benjitaylor/agentation](https://github.com/benjitaylor/agentation) |
| 18 | `3d-website-builder` | Rules for the 3D island: light, camera stops, speed | [Motionsites-AI/claude-skill](https://github.com/Motionsites-AI/claude-skill) |
| 19 | `break-ui` | Tests the demos like an awkward real visitor | emilkowalski/skills |
| 20 | `frontend-atlas` | One big effect per page, a stop button on anything that plays by itself, touch equals mouse | [flash-hero/GOATED-UI-SKILL](https://github.com/flash-hero/GOATED-UI-SKILL) |
| 21 | `gsap-performance` | Scroll movement without extra layout work | greensock/gsap-skills |
| 22 | `threejs` | Read for the ships and the stars, little applied | Source not written down |
| 23 | `apple-design` | Checked the design rules below | emilkowalski/skills |

**[Athenaion](https://github.com/Leonxlnx/athenaion)** (MIT) is not a skill, but the pages beside the home page follow its way of working: an art bible
before anything is built (`docs/WORLD.md`), a target for each place, and a loop of render, compare and repair the three biggest differences. The
code is our own. What we did not take is its size: a visitor gets a light picture here, and no 3D.

`dataviz` comes with Claude Code. It gave the harbour its rule: the place of a ship has to mean something.

## Skills for checking, not for design

| Skill | When | From |
|---|---|---|
| `agentation-self-driving` | Every look at the site. It is the default | [benjitaylor/agentation](https://github.com/benjitaylor/agentation) |
| `interrogate` | Before a big release: two agents try to break the change, and only what they prove counts | Shortened from [backnotprop/pstack](https://github.com/backnotprop/pstack) |
| `unslop` | Texts that sound like a machine | backnotprop/pstack |
| `how` | To understand a part of the code before changing it | backnotprop/pstack |
| `correct` | Finds mistakes that happened twice and makes them impossible: structure, types, lint, test, and a written rule last | backnotprop/pstack |
| `typescript-best-practices` | Stricter types. What can be a rule becomes one | backnotprop/pstack |
| `benchmark-checklist` | Before any number about speed is believed | backnotprop/pstack |

There is no installed skill for test coverage. The rules for tests are our own: "How to write a test" in `AGENTS.md`,
held by `eslint-rules/tests.mjs`. Two pages of pstack are worth reading first, "test behaviour, not implementation" and
"prove it works". Its `tdd` skill is for repairing a bug and advises against widening coverage.

The main Taste Skill was used as a checklist only. It is not installed, because it adds a script that runs after every reply.

## How each change is checked

1. **Look:** Agentation with `agent-browser`, without a window, on computer and phone sizes. Write a note on the page for
   everything that looks wrong, and repair each one.
2. **Positions:** `bun run scroll` looks at every stop on eight screen sizes, also for covered logos and buttons.
3. **Code:** `bun run check`: types, one form for all files, the rules, dead code, and the same thing written twice.
4. **Everything:** `bun run ci` adds the build, all tests and the coverage. A push runs it too.
5. **Speed:** Lighthouse, when the computer is quiet. Aim for 100. Stageshow's filming tool for the product demos.

`bun run health` shows all of it on one page. Playwright is for the automatic tests only.

## Reviewing by hand

1. Run `bun run dev` and open http://localhost:3000.
2. Click the round button at the bottom right, click anything, write a note.
3. Press copy and paste it to the coding agent.

Visitors never see that button.

## For later

- [product-launch-motion](https://github.com/AbubakrChan/product-launch-motion): a short promo video from the website link.
- [cinetic](https://github.com/Leonxlnx/cinetic): another option for a promo film.

## House rules for the site

- 8-point spacing grid, and one font size for each kind of text.
- Every box is night glass, from `components/world/boxes.css`. The resume is paper.
- Real facts only, from the resume and repos. No invented numbers.

## A browser inside Herdr, to look at the site

For the owner to look, beside the chat. Agentation checks stay as they are: invisible, with `agent-browser`.

It is the browser of [Cockpit](https://github.com/quaresc/cockpit/blob/main/docs/browser.md), a real Chromium window laid over a column of Herdr. In this order, each step from its documentation:

1. Install Cockpit with its `install.sh` and `COCKPIT_NO_SETUP=1`, then `cockpit browser install`.
2. Put `"frontend": "app"` in `~/.config/cockpit/config.json`. Without it the column says "The Chromium side browser is off" whenever the older Herdr for the terminal runs too.
3. `cockpit app install`. It switches the window to Cockpit's own view once: `layout.switch` goes back.
4. Copy `packages/browser/mods/cockpit-browser` into Herdr's `mods`, clone the layout `main`, and add the block `web` from the recipe of that package, hidden, at the end of the row `sheet`, so that it can be dragged wider. A key with `layout.toggle {id: "web"}` opens and closes it.
5. The owner runs `cockpit options set sideBrowser chromium`. Cockpit takes this only from a person, so an agent asks and never works around it.
6. End the hub once (`pkill -f '(^|/)cockpit hub$'`), then `cockpit browse http://localhost:3000`.

The shortcuts, on a Mac:

| Keys | What they do |
| --- | --- |
| `⌘⌥B` | Opens and closes the browser. Our own key, for the layout `main-browser`, in Herdr's `keys.json` |
| `⌘⇧L` | The next layout: the view without the browser, or Cockpit's own |
| `⌘T`, `⌘W` | In the browser: a new tab, close the tab |
| `⌘L`, `⌘R` | In the browser: to the address, load again |
| `⌘[`, `⌘]` | In the browser: back, forward |
| `⌥⌘I` | In the browser: developer tools |

The button with the two screens shows the page as a phone, a tablet or a laptop. A browser belongs to one agent's chat and hides while another one is in front.

What does not fit, tried on 2 January 2027:

- **Deck Browser** sends pictures of a page: about 19 a second while scrolling, half as sharp on a Retina screen. Good for a remote machine, not for judging this site.
- **Lusor Phones** shows Android phones. An iPhone needs Xcode or an account there.
- **A real iPhone**: iPhone Mirroring shows and controls it without a cable, and the phone may stay locked. It does not show how smooth a page is. For that, a finger on the phone.

Lesson: read the documentation of a tool from top to bottom before the first try.

## An editor inside Herdr

For the owner to read, change and practise beside the chat. Agents edit as before.

| Keys | What they do |
| --- | --- |
| `⌘⌥E` | Opens and closes the editor column |
| `⌘⌥B` | Opens and closes the browser column |
| Drag the line beside a column | Makes it wider or narrower. Between code and result: higher or lower |
| `⌘` + click on a path in the chat | Opens that file in the editor |
| `⌘S` | Saves. Nothing is saved by itself |
| `⌘F`, `⌘⌥F` | Find, find and replace |
| `⌘/` | Comments a line out or in |
| `⌥↑`, `⌥↓` | Moves a line |
| `⌘⇧V` | Markdown, pictures and PDF as they look |
| `⌘W` | Closes the file |

If an agent changes an open file, the new text appears. If there is unsaved text, the editor asks which one to keep.

### Set it up again, step by step

All paths are in `~/.config/herdr-app`. Save `keys.json` and the layout first.

1. Get [File Editor](https://github.com/stefanoginella/herdr-powertools/tree/main/packages/file-editor) of the Herdr Power Tools. Copy its `mods/file-editor` and `mods/editor-links` into `mods`, then run `herdr-app check` on both.
2. Our own layout is a copy of Herdr's: `herdr-app do layout.clone '{"name":"main","as":"main-browser"}'`.
3. In `layouts/main-browser.json`, name both link handlers: `"link_handlers": ["cockpit-browser", "editor-links"]`.
4. In the same file, find the row `sheet` and put this column at its end, beside `main` and `panel`. Only there can it be dragged wider: the row around it, `work-body`, has `"resizable": false`. The terminal is optional, `t7` stands for the address of a running one:

   ```json
   {
     "id": "code",
     "type": "column",
     "size": { "px": 620 },
     "min": 360,
     "max": 1100,
     "divider": { "width": 1, "color": "border", "hover": "accent" },
     "hidden": true,
     "children": [
       {
         "id": "code-editor",
         "type": "block",
         "size": { "weight": 3 },
         "content": { "mod": "file-editor", "props": { "tab": "side", "open": "/full/path/to/a/folder/" } }
       },
       { "id": "code-result", "type": "block", "size": { "weight": 1 }, "content": { "terminal": "t7" } }
     ]
   }
   ```

5. Merge the `keys.json` of the package into ours. Then add the two keys to three sections, because the editor takes keys before the window does:

   ```json
   {
     "layout:main-browser": { "cmd-alt-e": "layout.toggle:code", "cmd-alt-b": "layout.toggle:web" },
     "mod:file-editor": { "cmd-alt-e": "layout.toggle:code", "cmd-alt-b": "layout.toggle:web" },
     "mod:file-editor > Input": { "cmd-alt-e": "layout.toggle:code", "cmd-alt-b": "layout.toggle:web" }
   }
   ```

6. `herdr-app status` must show `"errors": []`. Press `⌘⌥E` in the chat and inside the editor.

Two changes of ours in `mods/file-editor/main.js`, marked with "Changed here". An update of the mod has to get them again:

- `codeColors` has the colours of the owner's study pages. Dark: words `#9db8ff`, types `#6fd6d6`, numbers `#ffb07a`, texts `#6fd3a0`, comments `#8d94a3`, all other code `#c3c6cf`, background `#141821`. The font is JetBrains Mono.
- `props.open` shows a file at once. A path that ends with a slash is a folder, and a folder shows its newest `.cpp` file.

Mistakes already made: `⌘⌥D` cannot be a key here, macOS keeps it for the Dock. A long path that breaks into two lines in a terminal cannot be clicked. A new column needs a second before `layout.show` finds it.

## Many agents on one project

From the talk [Multiplayer Software Factories](https://www.youtube.com/watch?v=jff02Et8VvA) by Patrick Debois (AI Engineer, 32 minutes), compared on
2 Jan 2027 with our own log of a day with up to five agents. Its main point, and ours: writing the code is not the slow part. Bringing it together is.

| Idea | Minute | With us |
|---|---|---|
| Split the work, and say first what you will touch | 5 to 7 | Each agent has its own folder and branch, and writes down its files, the shared names it changes and what must stay true |
| Two changes can each be right and wrong together: one counts in cents, the other shows dollars | 10 | Before joining: who else uses a name that changed, and one sentence, "together this means ...". Real case: the grass was built in a new way, and the pictures of the ships were still drawn in the old one |
| Nobody waits while holding something | 8 to 10 | A full run gets its build, check and browser places all at once or none. Before, 26 minutes of a day stood idle |
| Steady tests (ours, not from the talk) | | A new browser test runs 10 times on a busy computer before it is joined. 4 of 28 runs were red, most of them by chance |
| Try the next joins before their turn | 11 to 12 | Trial merges cost nothing. Full runs of several at once do not fit on this computer, so finished jobs are joined in groups |
| Review by risk, and keep decisions where they can be searched | 13 to 21 | A diary with reason and proof for each decision. Nothing goes live without the owner's yes |

Open, for the owner: not testing exactly the same commit a second time before a push, and one page that shows who does what and what waits for a yes.

## Change log
| 2 Jan 2027 | Nothing to press lies under the guide bar, its line or its boat where a chapter rests, at eight sizes. "Email me" is lit on low phones too. Who reads "Shall we talk?" is not sent there. A result that was found goes along when the tablet is turned, and each quick arrow key counts. Tests about the 3D world have a steady clock, with their own clock inside of it where they bring one | `break-ui`, `principle-prove-it-works` | `components/world/scene.css`, `components/lighthouse/last-light.ts`, `components/lighthouse/leading/helm.ts`, `tests/e2e/3d.e2e.ts` |
| 2 Jan 2027 | The last light: at sunrise the keeper puts the lamp out, and a moment later its light is in the button "Email me". It waits until both can be seen, also on a phone. Without the 3D world the button is lit from the start | `design-taste-frontend`, `choreograph` | `components/lighthouse/last-light.ts`, `components/sections/contact.css` |
| 2 Jan 2027 | On the smallest phones the names of the holiday photos fit under their photos, and "Fixed size" stays in its column | `break-ui` | `components/demos/photos.css`, `components/play/proof.css` |
| 2 Jan 2027 | Eight repairs of the lights and the boat, found by a second pair of eyes. A mouse that crosses the window once finds the line: the two lights catch each other. No result while its lights are out of the picture. Nothing invisible lies over a button. The boat rests exactly on a light, and can be seen with its mark on a phone held sideways too | `gestures`, `accessible-animation`, `principle-prove-it-works` | `components/lighthouse/leading/pilot.ts`, `components/journey/trip.ts`, `components/journey/guide.css` |
| 2 Jan 2027 | The line at the foot of the page is a course on a sea chart: dashes ahead, light behind, a light for each chapter and three small ones for the leading lights. The boat can be dragged, a press on the line goes there, and the arrow keys go from light to light. Up and down still scrolls | `gestures`, `design-taste-frontend`, `accessible-animation` | `components/journey/rudder.ts`, `components/journey/CourseLine.tsx`, `components/journey/guide.css` |
| 2 Jan 2027 | The opening is steered by two leading lights, as in a real harbour: with the mouse, a finger or the arrow keys. In line they show a result: a lane of light, a lamp for each of the 28 integrations, a spark for each of the 719 commits, and the sparks lie down as the line on the map. Scrolling alone shows all three. The stars in the sky and their hint are gone, and so is the small boat at anchor | `design-taste-frontend`, `gestures`, `choreograph`, `agentation-self-driving`, `principle-prove-it-works` | `components/lighthouse/leading/`, `components/lighthouse/world/opening.ts`, `components/sections/hero.css` |
| 2 Jan 2027 | `bun run same <commit>` shows whether a change that nobody should see really changes nothing, in up to twelve settings and in the 3D world. By hand, not in the gate | None | `scripts/same.mjs`, `scripts/same/`, `scripts/copy.mjs` |
| 2 Jan 2027 | Who lies on top of whom has a name in 24 more places, and no number is left. Nothing looks different | None | `app/names.css` (`--layer-…`), `eslint-rules/even.mjs` |
| 2 Jan 2027 | One press for everything: it gives way by the same small step, changes its colour at once, and does not move for somebody who wants less motion. Cards light up, white buttons get darker | emil-design-eng | `app/names.css` (`--press`), `app/globals.css`, seven style files, `eslint-rules/even.mjs` |
| 2 Jan 2027 | A press changes the colour at once, on every button, row and fold of words. So it can be seen on a phone and with less motion too, where nothing moves | emil-design-eng | `app/names.css`, `components/ui/button.css`, `choices.css`, `fold.css`, `tests/e2e/buttons.e2e.ts` |
| 2 Jan 2027 | Words have four whites instead of twelve, and filled gold stands behind words only on the main button. The difference is a few percent | None | `eslint-rules/even.mjs`, eight style files |
| 2 Jan 2027 | One page has one name: a link to a project says "Try it" where its demo cannot be played yet, and "See the project" where one has just played with it. All words of links come from one list | None | `lib/links.ts`, `eslint-rules/even.mjs` |
| 2 Jan 2027 | Every button answers in every state, and a test compares them: rest, keyboard, mouse, pressed, busy, and chosen in a row. In the 3D world the gold line, three rows of choices and the pause button did not answer the mouse, four rows and a fold of words did not show a press, and the light of the lighthouse washed out the words of the second button of the first screen | emil-design-eng | `tests/e2e/buttons.e2e.ts`, `components/ui/choices.css`, `fold.css`, `components/world/world.css`, `components/sections/hero.css` |
| 2 Jan 2027 | The one-minute trip starts only when somebody presses it. The main button has no arrow. What opens more in the career card has the gold line like its relatives | None | `components/journey/trip.ts`, `Guide.tsx`, `Showcase.tsx`, `Fold.tsx` |
| 2 Jan 2027 | The lamp is on. The main button is filled gold with dark words, and no blue one is left. Chosen tabs are lighter glass with a bright edge. Everything else that opens or plays has one gold line, play and pause have one round button and one set of signs, and every button answers the mouse. Two rules keep it so | `emil-design-eng` | `components/ui/Button.tsx`, `button.css`, `PlaySign.tsx`, `choices.css`, `fold.css`, `eslint-rules/even.mjs` |
| 2 Jan 2027 | One part for everything one presses: `<Button look="main">`, as a button or, with `href`, as a link, and busy when it has to be. Nothing looks different yet | None | `components/ui/Button.tsx`, `components/ui/button.css` |
| 2 Jan 2027 | Three faults of the live site. The single skills in the harbour stand on a pane, so the lighthouse no longer runs through the words. The phone menu keeps the keyboard inside and gives it back, and Back closes it, in the same way as the resume. All seven work highlights can be reached in every window, and the list shows when it goes on | None | `lib/on-top.ts`, `components/layout/Navbar.tsx`, `components/play/highlights.css`, `components/harbour/harbour.css` |
| 2 Jan 2027 | A test looks at every built page: the order of the layers has to come before the first style. Without that one line the page loses its spaces, colours and sizes | None | `tests/e2e/pages.e2e.ts`, `scripts/mutants/mistakes.mjs` |
| 2 Jan 2027 | The hint about the stars no longer lies on the highlights button in windows from 640 to 767 wide | None | `components/sections/hero.css`, `tests/e2e/hero.e2e.ts` |
| 2 Jan 2027 | The last seven `!important` are gone. All our styles stand in one layer, `parts`, and `app/calm.css` stands outside it, so less motion and the colours of a device win by themselves. Who wins between two parts is as before. A file that forgets the layer is stopped by a rule. The bundled kit keeps its nine; only its shield against the styles of a site moved into our layer, because it has to stand where ours stand | None | every style file of ours, `app/layers.css`, `app/calm.css`, `components/stageshow/kit/stage.css`, `eslint-rules/one-home.mjs` |
| 2 Jan 2027 | A push does not run the tests a second time when exactly that commit passed a full run less than 24 hours ago: the rules, their proof and the build still run. The one who joins the branches notes the commit in `.git/health/green-commit`, and no switch can do it. The owner agreed on 2 Jan 2027 | None | `.githooks/pre-push`, `tests/logic/push.test.ts` |
| 2 Jan 2027 | `bun run test:near` also works for a whole branch: with everything committed, or with `main` behind it, it takes all that differs from main. One list of which test reaches which file serves every worktree. A style in `app/` and a deleted file no longer slip through. The gate before a push takes all its places at once | None | `scripts/near.mjs`, `scripts/near/choose.mjs`, `scripts/health/saved.mjs`, `.githooks/pre-push` |
| 1 Jan 2027 | Tailwind is gone. Only our own CSS is left, every shared name has its home in `app/names.css`, and two rules keep it so: a class has to stand in one of our style files, and nothing may bring Tailwind back. Every page is 7 to 8 KB lighter, the home page 76 KB in place of 83. The same browsers as before, from Chrome 111, Firefox 111 and Safari 16.4 on. Compared with the last version that had it, in 13 settings and with the 3D world: nothing looks different | None | `app/names.css`, `app/reset.css`, `eslint-rules/even.mjs`, `eslint-rules/index.mjs`, `package.json` |
| 1 Jan 2027 | Fourth step without Tailwind, second half: the project pages, the project cards and the drawing of a system have their own styles. No class of Tailwind is left. Compared on all eight pages in 14 settings | None | `app/projects/[slug]/project.css`, `components/projects/project-card.css`, `components/projects/diagram.css` |
| 1 Jan 2027 | One place for what the device of a visitor asks for, less motion and its own colours, in place of ten copies with !important, which stands nowhere else any more. The engine of the harbour hands its places over as variables now, and the chart reads whether it may turn, so nothing has to be beaten there. Nothing looks or moves differently | None | `app/calm.css`, `components/harbour/pier.ts`, `components/play/voyage.css` |
| 1 Jan 2027 | Fourth step without Tailwind, first half: the first screen, the frame around every page and the change between pages have their own styles. Compared with the site before in 14 settings | None | `components/sections/hero.css`, `app/page.css`, `app/layout.tsx`, `app/template.tsx` |
| 1 Jan 2027 | Third step without Tailwind: the menu and the contact panel have their own styles. Compared as before, and also with the phone menu open, under the mouse, with the keyboard and on a tablet: nothing is painted differently. The lines of the menu button move on the usual curve now, as quickly as before | None | `components/layout/menu.css`, `components/sections/contact.css` |
| 1 Jan 2027 | Second step without Tailwind: the width of a page, sections, chapter titles, footer, blog, post card, "page not found" and small parts have their own styles, each beside its part. Compared at five widths, in two low windows, sideways, with more contrast, in forced colours, printed and with movement: nothing is painted differently. In the footer a colour changes on the usual curve now, and its words in 200 ms and not in 300 | None | `app/page.css`, `app/blog/blog.css`, `components/layout/footer.css`, `components/play/post-card.css`, `components/ui/broken.css` |
| 1 Jan 2027 | First step without Tailwind: what it took away from the browsers, such as space around headings, is our own small file now. The built styles are the same to the letter, apart from the names of the two fonts | None | `app/reset.css`, `app/globals.css` |
| 1 Jan 2027 | No file grows without an end: 400 lines of code or 600 of styles, and a ceiling of its own for the seven that were longer already. Nothing was split | None | `scripts/health/limits.json`, `eslint-rules/even.mjs`, `scripts/honest/settings.mjs` |
| 1 Jan 2027 | One part for everything that is folded away, in the two looks there were: the golden button, and a blue line of words. Nothing looks different | None | `components/ui/Fold.tsx`, `components/ui/fold.css`, `eslint-rules/even.mjs` |
| 1 Jan 2027 | One timer for every part that waits or repeats: `useTimer` can wait once too, and six parts that kept a timer by hand use it. Two checks are wider: a timer by hand in a component or a hook, and an effect that starts the shared timer and never stops it | None | `hooks/useTimer.ts`, `hooks/useTurn.ts`, `components/play/`, `components/graph/SystemFlow.tsx`, `eslint-rules/index.mjs` |
| 1 Jan 2027 | A busy button keeps the keyboard, everywhere. In three demos it fell off the button that was pressed, and the reader had to start at the top of the page. The yes and no of the plan demo keep it too. Nothing looks different | None | `components/ui/BusyButton.tsx`, `components/demos/`, `eslint-rules/even.mjs` |

History only. To make a change you need the rules below, not this table.

| Date | What changed | Skills | Main files |
|---|---|---|---|
| 31 Dec 2026 | Glass menu, Apple type and colours, calmer motion, page transitions | `apple-design-glass`, `glassmorphism`, `emil-design-eng`, `choreograph`, `improve-animations`, `micro-interaction`, `page-transition-animation` | `app/globals.css`, `components/layout/Navbar.tsx`, `components/ui/LiquidGlass.tsx` |
| 31 Dec 2026 | Animated pictures for each project | `stageshow` | `components/stageshow/` |
| 31 Dec 2026 | Two design reviews, nine notes fixed | `agentation-self-driving` | `components/sections/` |
| 31 Dec 2026 | Scroll story, system diagrams, share image, cursor demos | `cinematic-scroll-websites`, `gsap-scrolltrigger`, `gsap-react`, `animated-svg`, `stageshow`, `taste-copywriting` | `components/story/`, `components/projects/SystemDiagram.tsx`, `app/opengraph-image.tsx` |
| 31 Dec 2026 | Real film on the AI Video Studio card, one clear contact action | `stageshow`, `agentation-self-driving` | `components/stageshow/`, `components/sections/Contact.tsx` |
| 31 Dec 2026 | Project pages: results first, next project, skip link, six notes fixed | `agentation-self-driving`, `taste-copywriting` | `app/projects/[slug]/page.tsx`, `content/projects/` |
| 31 Dec 2026 | Lighthouse at night in the hero and at sunrise in Contact, drawn in one WebGL shader with no library or images. Pauses off screen, lowers its own resolution on slow machines, shows a still frame when motion is reduced | None directly: written for this site, checked with the five steps above | `components/lighthouse/` |
| 31 Dec 2026 | No errors or warnings left: Next.js updated, lint cleaned up, and sections no longer stay hidden for people who reduce motion | `gsap-react`, `accessible-animation`, `agentation-self-driving` | `lib/gsap.ts`, `hooks/`, `components/graph/`, `components/sections/About.tsx` |
| 31 Dec 2026 | The lighthouse became a real 3D island. Scrolling flies the camera from the sea to the lamp, stopping at three results. All built in code with three.js. The idea of building a whole world in code came from [Athenaion](https://github.com/Leonxlnx/athenaion); no code was copied | `3d-website-builder`, `cinematic-scroll-websites`, `gsap-scrolltrigger`, `accessible-animation` | `components/lighthouse/`, `components/sections/Hero.tsx` |
| 31 Dec 2026 | Four demos to play with instead of watch: plug in an app, judge an AI answer, find the bad day, compile a sentence. Two new projects | `agentation-self-driving` (four notes fixed), `taste-copywriting`, `accessible-animation` | `components/demos/`, `content/projects/` |
| 31 Dec 2026 | AI Workspace: one small working product, played in five steps with a made-up shop. New picture on the Integrations card | `taste-copywriting`, `accessible-animation` | `components/demos/Workspace.tsx`, `content/projects/cimba.md` |
| 31 Dec 2026 | Tried to break the five demos: odd messages, going back mid-way, keyboard only, tiny phones, 200% zoom. Fixed what broke | `break-ui` | `components/demos/` |
| 31 Dec 2026 | Lighthouse: visitors steer the light. Added rocks close to the camera, mist, window glow, gulls and a boat | `3d-website-builder`, `frontend-atlas` | `components/lighthouse/world/` |
| 31 Dec 2026 | Plain text made playable: a sea chart of my career, before/after results, skills that show where they were used, all demos on the home page, "Play it for me" | `frontend-atlas`, `taste-copywriting`, `accessible-animation` | `components/play/`, `components/sections/About.tsx` |
| 31 Dec 2026 | Moved from npm to bun: a clean install takes 0.4 s instead of 3.9 s | None | `bun.lock`, `package.json` |
| 31 Dec 2026 | 3D logos on the sea chart, with each company's current logo. Reviewed, four notes fixed | `agentation-self-driving` | `components/play/Voyage.tsx`, `public/logos/` |
| 31 Dec 2026 | Every project and both blog posts now have something to play with: AI workers, a render farm, crashing a film, my Claude Code skills, agent loop against compiler, merging files. Four review notes fixed | `agentation-self-driving`, `accessible-animation`, `taste-copywriting` | `components/demos/` |
| 31 Dec 2026 | A phone, a chat report, app permissions, a failure alert and a query log in the demos. Each project told in three sentences, with the long text folded away | `stageshow` (its phone and message parts), `taste-copywriting` | `components/demos/`, `components/play/Story.tsx`, `components/stageshow/kit/` |
| 31 Dec 2026 | A back bar that hides while you read down and returns when you scroll up, new taglines, picture cards for the blog. Three review notes fixed | `frontend-atlas`, `agentation-self-driving` | `components/layout/PageBar.tsx`, `components/play/PostPicture.tsx` |
| 31 Dec 2026 | Weak phones, slow networks and data savers get the flat lighthouse and no videos that start by themselves | `frontend-atlas` | `lib/light.ts` |
| 31 Dec 2026 | Seven real results shown as stars in the night sky. The visitor's light opens each one, and a button lists them all | `3d-website-builder`, `threejs`, `agentation-self-driving` | `components/play/Highlights.tsx`, `components/lighthouse/world/` |
| 31 Dec 2026 | A "Why it matters" line on every project, written for someone who does not write code | `taste-copywriting` | `content/projects/` |
| 31 Dec 2026 | Fixed the phone that left its place when a page was opened from the home page | `break-ui` | `components/demos/CustomerPhone.tsx` |
| 31 Dec 2026 | Skills became a sky: pick a role or a skill and the projects that used it light up. The dot menu became a lamp on a rope | `frontend-atlas`, `choreograph`, `accessible-animation` | `components/play/SkillSky.tsx`, `components/journey/` |
| 31 Dec 2026 | The blog cards act out their idea in a short film that can be paused, with a plain summary | `stageshow`, `taste-copywriting` | `components/stageshow/PostScene.tsx`, `components/play/PostCard.tsx` |
| 31 Dec 2026 | Architecture is now four real systems. A light travels through each part, and a "What if" button shows what happens when something goes wrong | `frontend-atlas`, `choreograph`, `agentation-self-driving`, `accessible-animation` | `components/graph/SystemFlow.tsx`, `components/graph/systems.ts` |
| 31 Dec 2026 | Styles travel inside the page, and logos are smaller, so slow phones show the page sooner | `frontend-atlas` | `next.config.ts` |
| 31 Dec 2026 | The first words on the home page are visible from the first moment. They used to fade in, which made slow phones wait | `frontend-atlas` | `app/globals.css` |
| 31 Dec 2026 | One design rule for the whole site, written below, and every page measured against it | `frontend-atlas`, `apple-design` | all style files |
| 31 Dec 2026 | "Play it for me" on every demo: a hand presses the buttons, one plain sentence explains each step, and the last line says what it means in real life | `stageshow`, `taste-copywriting` | `components/demos/Guided.tsx`, `components/demos/tours.ts` |
| 31 Dec 2026 | The boat sails by itself and each job shows its result. Anyone can take over or pause it | `choreograph`, `accessible-animation` | `components/play/Voyage.tsx`, `components/play/JobDemos.tsx` |
| 31 Dec 2026 | One night sky behind every page that turns to dawn as you scroll | `frontend-atlas` | `app/globals.css` |
| 31 Dec 2026 | Blog posts are a few plain sentences with the detail inside, and the full text folded away | `taste-copywriting` | `components/play/Ideas.tsx` |
| 31 Dec 2026 | Links to a section land on it, and the address follows the reader | `frontend-atlas` | `lib/journey.ts`, `components/journey/HomeScrollBridge.tsx` |
| 31 Dec 2026 | The pendulum became a line of time: a degree and two internships at once | `taste-copywriting` | `components/play/JobDemos.tsx` |
| 31 Dec 2026 | Skills became a night harbour. Each project is a ship, each skill it used is a crate, and the best matches for a role dock nearest. Every crate has one plain line about what the skill did | `dataviz` (position has to mean something), `3d-website-builder`, `threejs`, `frontend-atlas`, `accessible-animation` | `components/harbour/` |
| 31 Dec 2026 | The ships use the recipe that made the lighthouse look real: a true outline first, small real parts, worn paint, one light that casts shadows, and foam where they meet the water | `3d-website-builder` | `components/harbour/ship.ts` |
| 31 Dec 2026 | Harbour reviewed: names point to their ship, the answer shows together with the ships, and picking single skills is a real button. Measured with the processor slowed 4 and 6 times | `agentation-self-driving` for the review. Speed is measured separately, in the browser | `components/harbour/` |
| 31 Dec 2026 | Ships plan a route around each other, so hulls never cross, even when a visitor changes their mind half way. Checked with a small test of random switches | `threejs` | `components/harbour/traffic.ts` |
| 31 Dec 2026 | "Play it for me" keeps the result of each step on screen, not only the button. All 11 demos measured at a laptop window size | `break-ui`, `stageshow` | `components/demos/Guided.tsx`, `components/demos/tours.ts` |
| 31 Dec 2026 | One night, one boat: chapters as questions, a boat that shows what comes next, and a hands-free trip that any scroll, tap or key stops. The home page went from 21 screens to about 10 | `frontend-atlas`, `accessible-animation`, `taste-copywriting`. Also research from Nielsen Norman Group, Codrops and Awwwards | `components/journey/`, `components/play/Showcase.tsx` |
| 31 Dec 2026 | Strict checks with messages an agent can act on, each proven on the real broken code from history. They showed one part of the structure was wrong, so everything that moves by itself now lives in its own engine file | None: written from the project's own history | `eslint-rules/`, `AGENTS.md`, `lib/scene.ts` |
| 31 Dec 2026 | One set of shared colours in `app/globals.css`. Hand-typed colours went from 551 to 269, and a check now catches a new one and can fix it with `bun run lint:fix` | None: written from the project's own styles | `app/globals.css`, `eslint-rules/index.mjs` |
| 31 Dec 2026 | "Building Cimba" is now called "AI Workspace" | None | `content/projects/cimba.md` |
| 31 Dec 2026 | Trip reviewed on the real page: on phones the trip button now says what it does, and the IIT logo lost its grey square. The build now stops if a rule is broken | `agentation-self-driving` | `components/journey/`, `package.json` |
| 31 Dec 2026 | The "Race again" button only replayed an animation. A slider now shows what the faster search means in seconds of waiting | `taste-copywriting` | `components/play/JobDemos.tsx` |
| 31 Dec 2026 | Resume opens on the page as paper lit by the lighthouse, with Download and Close always in reach. The words are read from the PDF by `bun run resume`, so they fit a phone, and `bun run check` fails if the PDF changes and the page does not. Nothing is loaded before the click | `frontend-atlas` (one effect: the beam swings once), `emil-design-eng` (how fast it opens and closes), `mobile-native` (screen height, notch, scrolling, 48 px touch targets) | `components/resume/`, `scripts/resume.mjs`, `components/layout/Navbar.tsx` |
| 31 Dec 2026 | Stricter checks: loops, timers, 3D clean-up, server code in the browser, styles from another file, pictures without a size, links and words. They found textures that were never given back, two loops inside components and a start that could not be called off. All fixed | None: written from the project's own history | `eslint-rules/`, `AGENTS.md`, `components/lighthouse/`, `components/play/glide.ts`, `lib/scene.ts` |
| 31 Dec 2026 | A lighter site. Each project page loads only its own demo, folded parts of the home page load when a reader comes near, the fonts hold only the weights we use, and logos are remembered for a day. The hero no longer makes the browser lay out the page several times a frame. Compared picture by picture with the version before | `frontend-atlas` (performance), `60fps-animation`, `gsap-performance`, `threejs` | `components/demos/index.tsx`, `components/lighthouse/lantern.ts`, `components/harbour/pier.ts`, `lib/fonts.ts`, `next.config.ts` |
| 1 Jan 2027 | Removed what no page uses: the old career graph and system map, particle backgrounds, text effects, six old logos and two packages. They are still in the git history | None | `components/`, `lib/`, `public/logos/` |
| 1 Jan 2027 | The lighthouse world becomes the map. After the last result the camera climbs until the island is a mark on the sea, and lands exactly on the first port of the career chart, which is now drawn on the same living water. Scenes dissolve into the page instead of ending in a line | `frontend-atlas` (scroll scenes, native scroll timelines), `accessible-animation` | `components/lighthouse/`, `components/sections/Hero.tsx`, `components/play/voyage.css` |
| 1 Jan 2027 | Tested with real finger swipes and touch mode, which showed the name sitting too high in the phone menu bar. Test phone sizes in touch mode, not only at a small width | None | `components/layout/Navbar.tsx`, `components/demos/demos.css` |
| 1 Jan 2027 | A new icon for tabs and home screens: the lighthouse and its beam, in the shared colours. The tab showed a tiny blue letter, and `favicon.ico` was still the Next.js triangle. The small size is its own drawing on a 16 px grid, not a shrunk one. `bun run icons` writes every size. The browser bar now has the colour of the sky | `frontend-atlas` (colours come from the shared set), `emil-design-eng` (fewer parts, judged at real size, no movement) | `scripts/icons.mjs`, `app/icon.svg`, `app/manifest.ts` |
| 1 Jan 2027 | Lighter pictures that look the same. Film stills and posters are WebP (quality 80) instead of JPEG, four logos are no bigger than a 3x screen shows them, and 19 SVG logos lost editor data and extra decimals. Picture downloads fell by 24% on the home page, 40% on AI Video Studio and 25% on Integrations. A changed picture has a new name (`-2`, or its width), because browsers keep the old one for a day. No AVIF: it saved about 10 KB more on one page, not worth a second format. Compared with the old build at 1x, 2x and 3x | `frontend-atlas` (performance, checks in a real browser) | `public/`, `components/demos/apps.ts`, `components/harbour/cargo.ts`, `components/graph/systems.ts` |
| 1 Jan 2027 | The first words can no longer stay on top of the career map. The animation held on to elements that a live edit had replaced, so it faded the old ones. Now the scroll writes numbers on the section and the styles read them, with the same look and timing. The film story had the same weakness and is built again after each render. A new check finds scroll scenes that can fall behind | `gsap-scrolltrigger`, `gsap-react` | `components/lighthouse/flight.ts`, `components/sections/hero.css`, `components/story/FilmStory.tsx`, `eslint-rules/` |
| 1 Jan 2027 | Tests that live in the project. They open every page, follow every section link, read the resume by keyboard, play all 11 demos and the whole trip, and sail the ships through 60 random changes. Every word and number of every page is kept in a file, because pictures of a page also change when only the browser does. A second script makes 12 deliberate mistakes to prove the tests notice | None: written from the project's own history | `tests/`, `playwright.config.ts`, `scripts/mutants.mjs` |
| 1 Jan 2027 | What a visitor sees when something breaks. A broken demo, section or 3D scene fails alone, and a broken page says so and offers a way back. Browser errors and page loads over 10 seconds go to our own server log, without cookies or anything about the visitor. Wrong front matter stops the build and names the file and the field. A 3D scene that crashed used to turn flat in silence, and now it is reported. The home page grew by 1.4 KB as sent | None: written for this site | `components/ui/Safe.tsx`, `lib/report.ts`, `lib/invariant.ts`, `lib/contract.ts`, `app/api/problem/route.ts` |
| 1 Jan 2027 | TypeScript has its own command and is part of every publish, with three stricter settings | None | `tsconfig.json`, `package.json` |
| 1 Jan 2027 | One set of names for colours, text, corners, space, times, layers, shadows and screen widths, for style files and classes alike. Checks read the names from `app/globals.css` and find a value typed by hand, a name that does not exist and a name nobody uses. Nearly equal shades and times became one. The light in the Architecture map is gold again. Compared picture by picture with the version before | None: written from the project's own styles | `app/globals.css`, `eslint-rules/names.mjs`, `eslint-rules/index.mjs`, all style files |
| 1 Jan 2027 | One world behind the whole home page, first rough version. The night is one lap around the lighthouse: the camera comes down from the map to the boat, passes a light at sea for each of the three projects, reaches the harbour, goes through a storm that follows the visitor's own system, and ends at sunrise with the footer on the water. One canvas instead of three. Ships wait for a free route instead of crossing | `3d-website-builder` (one light, rests where people read, separate phone framing), `cinematic-scroll-websites` (one number from the scroll drives everything), `frontend-atlas` (one renderer, compile before showing), `choreograph` (the boat leads, the rest follows), `accessible-animation` (no world for people who want less motion, no flicker), `threejs`, `gsap-scrolltrigger` | `components/world/`, `components/lighthouse/world/`, `components/harbour/` |
| 1 Jan 2027 | `bun run dead` finds what nobody uses: files, functions, types, packages, styles, pictures, and parts that are never shown. It is part of `bun run check`. Removed the old blog preview, two builders of the old career graph, three index files, six styles and about 20 needless exports. Copper, starlight and deep violet got a name, and a size in em or a pull back by a step now needs a name or a reason. Compared picture by picture with the version before | None: written from the project's own code, with [knip](https://knip.dev) | `scripts/dead.mjs`, `scripts/dead/`, `eslint-rules/index.mjs`, `app/globals.css` |
| 1 Jan 2027 | One command, `bun run ci`, runs every check on this computer. Git runs the quick ones before a commit and all of them before a push, once `bun run hooks` has turned that on. The bun and Node.js versions are fixed, and two clean builds without a network gave the same pages | None | `scripts/ci.mjs`, `.githooks/`, `package.json` |
| 1 Jan 2027 | The old icon is back: the blue d on black, because the owner likes it much better than the lighthouse. Every size now comes from this one drawing in `scripts/icons.mjs`, also `favicon.ico`, which used to be the Next.js triangle. | none | none |
| 1 Jan 2027 | `bun run health` shows on one screen, and on one page, if everything is fine. The page has a map of what the tests reach: browser, build and quick tests together. Coverage may not fall, and that is part of `bun run ci`. New quick tests for content files, dates, problem reports and the search for dead code | `dataviz` (the map and the small lines) | `scripts/health.mjs`, `scripts/health/`, `tests/logic/`, `scripts/ci.mjs`, `AGENTS.md` |
| 1 Jan 2027 | The resume opens inside the world: the page steps back, the sea and sky of that chapter stay, and the real lighthouse stands beside the paper and lights it. What plays by itself waits until it is closed. Printing gives the whole resume on two sheets; it used to print its first screen again and again. The storm has rain, a dark sky and a flash far away, once every few seconds at most. The studio's film plays on the sail | `3d-website-builder` (one light), `accessible-animation` (one soft flash, never a flicker), `choreograph` (the beam leads, the paper follows) | `components/resume/`, `components/lighthouse/world/` |
| 1 Jan 2027 | The resume is a treasure: one old sea chest on the shore at sunrise, closed, with a little gold light at its lid and a sign. Pressing it, or Resume in the menu from any chapter, opens it, and the paper rises out of it. Afterwards it stays ajar. Worn oak and iron with the same paint as the boats; nothing of the resume loads before the press | `3d-website-builder` (one object, lit well), `choreograph` (lid, light, paper, one after another in half a second), `emil-design-eng` (never a wait), `accessible-animation` (without the world the sheet simply opens) | `components/lighthouse/world/chest.ts`, `components/resume/` |
| 1 Jan 2027 | `bun run twice` finds the same function or block written in two places, also under other names, and says which shared one to use. It is part of `bun run check` and of the health page. `docs/SHARED.md` lists what is already shared. The readers for projects and posts, the two logos and the two demo pickers became one each | None: written from the project's own code | `scripts/twice.mjs`, `scripts/twice/`, `docs/SHARED.md`, `lib/content.ts`, `components/icons.tsx`, `components/demos/Guided.tsx` |
| 1 Jan 2027 | Tests follow one pattern, held by ESLint: a result in every test, no fixed waits, things found as a visitor finds them, no way out without a check, and names that say what a visitor gets. The existing tests were changed to it | None: written from the project's own tests | `eslint-rules/tests.mjs`, `tests/`, `AGENTS.md` |
| 1 Jan 2027 | The boxes belong to the world. Every box is a pane of night glass in the colour of the hour: blue at night, grey in the storm, plum at sunrise. The moon or the sun lights its real side, and the beam runs along the edge as it passes. When a box changes its content the old words leave before the new ones come, the box stays in its place, and it is only as tall as its words. Weak devices, less transparency, more contrast and the other pages get the same glass, solid. The blur behind the menu is gone. Small words in three project films are stronger. The lowest contrast is measured on the real picture | `glassmorphism` (four parts of glass, a solid version), `apple-design-glass` (light on the upper rim), `emil-design-eng` and `choreograph` (one goes, then the other comes, and the box holds still), `accessible-animation` (calm versions), `frontend-atlas` (surfaces), `agentation-self-driving` for the review | `components/world/boxes.css`, `components/world/boxes.ts`, `components/world/Lit.tsx`, `hooks/useTurn.ts`, `app/globals.css` |
| 1 Jan 2027 | The scroll of the home page, at every point and on every screen. Each chapter opens with a view that fits above the guide bar, and the camera looks for the free part of the picture. The map and its card, and buttons and what they change, are seen together. The trip moves 0.1 s after a press instead of after 3 s. A phone turned sideways has the guide in its menu. A turned phone keeps its place. `bun run scroll` takes pictures of every stop and lists words, logos and buttons that are faint, cut or covered | `agentation-self-driving` (three rounds and a last look that found nothing, 16 notes: 14 repaired, 1 was wrong, 1 left on purpose), `mobile-native` (small screen heights, safe areas, feedback on the press), `choreograph` (a title comes when the world has arrived, a longer way takes longer), `accessible-animation` (everything of this only where motion is wanted, the plain page stays whole) | `components/world/scene.css`, `components/journey/`, `components/world/course.ts`, `scripts/scroll.mjs`, `tests/e2e/scroll.e2e.ts` |
| 1 Jan 2027 | One way to know what is in view, to repeat something, to measure a width and to follow the scroll: four small hooks instead of copies in 23 components. Two new checks stop another copy, and an effect that does not say when it runs. The bar on project and blog pages now names the page once its title has scrolled away; it never did before | None | `hooks/`, `components/demos/cables.ts`, `components/journey/follow.ts`, `components/world/fit.ts`, `components/layout/PageBar.tsx`, `eslint-rules/`, `tests/e2e/effects.e2e.ts` |
| 1 Jan 2027 | One way for each job, with nothing changed to look at: one row of choices, one place that scrolls the page, one library for movement (43 KB less to load on the home page, 42 KB on the others), "use client" only where it is needed, and shared helpers for what was written in several ways. A rule names each | None: compared with pictures, styles and movement from before | `components/ui/`, `lib/scroll.ts`, `lib/spring.ts`, `lib/smooth.ts`, `eslint-rules/one-way.mjs` |
| 1 Jan 2027 | Vercel can build again: `bun run honest` no longer needs origin/main there, and still stops a push without it | none | `scripts/honest.mjs`, `tests/logic/honest.test.ts` |
| 1 Jan 2027 | One part for our own small pictures, with nothing changed to look at: ten plain `<img>` tags in eight files are `<SmallPicture>` now, so one exception stands where ten stood, and a rule names it | none, only tidying | `components/ui/SmallPicture.tsx`, `eslint-rules/one-way.mjs` |
| 1 Jan 2027 | Every value that is used more than once has one home: my name and addresses, the numbers about my work, the rhythm of a scene, the sizes of screens, the paints of the 3D world. The code reads them from there, and a rule or a quick test compares where nothing can be read. Every `!important` says why it is there. Nothing looks different | None: written from the project's own code | `lib/address.ts`, `lib/facts.ts`, `lib/screens.ts`, `components/lighthouse/world/paints.ts`, `eslint-rules/one-home.mjs`, `tests/logic/one-home.test.ts` |
| 1 Jan 2027 | A new icon for tabs and home screens: a gold crown on black, chosen by the owner from six drawings seen in real tab size. The blue d was hard to see there | `design-taste-frontend` (brand-mark) | `scripts/icons.mjs` |
| 2 Jan 2027 | What a talk about many agents taught us stands under "Many agents on one project" | none | `docs/UI-SKILLS.md` |

## Every point of the scroll

What a visitor should see where a chapter starts, in its middle and at its end. The title is always just below the menu.

| Chapter | Computer | Upright tablet | Phone | Phone sideways |
|---|---|---|---|---|
| Who is this? | Name left, lighthouse right. Then three results, each beside the tower. At the end the island shrinks to a mark on the map | Words above, tower below. Results below the tower | The same as the tablet | Like the computer, the guide lies in the menu |
| Where have I worked? | Map left, its card right, both whole. End: the camera comes down to the water | The same | Start: title and the whole map. Middle: the whole card. End: water and the lighthouse | Map beside the title, then the card alone |
| What have I built? | Title, buttons, light and boat left, card right, everything else I built below | Start: title, picture, buttons. Middle: buttons and card together | The same as the tablet | Picture beside the title. The card takes two turns |
| Can I do the job you have? | Roles, the lighthouse and the ships. Middle: what the best ship used. End: the storm comes up | The same | Roles, then tower and three ships between roles and bar. Middle: the card | Roles and the first ships, then the card |
| What if things go wrong? | Tower beside the title, the system, its sentence and buttons, the boat below them. End: first light | Tower and boat below the buttons | Start: title, storm, buttons. Middle: buttons and system together. End: the storm again under the last words | Tower beside the title, then the system |
| Shall we talk? | Panel left, lighthouse and chest right, footer on the water, all on one screen | Panel, lighthouse and chest below it. End: the shore and the footer | The same as the tablet | Panel left, lighthouse right, then the footer |
| 1 Jan 2027 | A box is lit only once React has taken it over. The light used to reach parts of the page that were still arriving, and React reported a page that does not match | None | `components/world/boxes.ts`, `components/world/Lit.tsx` |
| 1 Jan 2027 | Imports are written in one way, and new rules look at what a page shows: nothing heavy in the first load, keys that stay with their part, no lonely 0, and engines that are given their elements. `bun run test:dev` opens every page on the development server, where React says if the server and the browser made different pages. All 14,499 elements of the site look the same as before at three widths | None: written from the project's own code | `eslint-rules/parts.mjs`, `eslint-rules/index.mjs`, `tests/dev/`, `AGENTS.md` |
| 1 Jan 2027 | No long dashes any more in posts, project pages and the page title, and a rule so that they cannot come back. Ranges like 8–9 s stay | `unslop` | `content/`, `app/layout.tsx`, `eslint-rules/index.mjs` |
| 1 Jan 2027 | Speed numbers with their range and runs, old against new in turns, and a line with their age on the health page. Counted so far: bytes, drawing, memory, rest. Times and frames follow | `benchmark-checklist` | `scripts/bench.mjs`, `scripts/bench/`, `docs/SPEED.md` |
| 1 Jan 2027 | Types that cannot lie: a missing item of a list, a claimed type and an option that was given nothing now stop the build, in the Stageshow kit too. For that our copy of the kit differs from the published one in about fifteen small places. The ships, the 3D shapes and the chart are the same to the last number | `typescript-best-practices` | `lib/list.ts`, `lib/dom.d.ts`, `tsconfig.json`, `eslint.config.mjs` |
| 1 Jan 2027 | No mistake twice. `bun run honest` stops when a check is switched off, a rule or limit gets weaker, or an exception is new. Three more checks for mistakes that had none: every icon is the same drawing, engines read sizes before they write styles, and no text names a file or command that is gone. The second one found two places in the 3D world that made the browser lay out the page on every frame. One table in `AGENTS.md` says what holds each rule, and what nobody holds | `correct` | `scripts/honest.mjs`, `scripts/honest/`, `scripts/icons.mjs`, `scripts/dead/names.mjs`, `eslint-rules/parts.mjs`, `AGENTS.md` |
| 1 Jan 2027 | Every line of our code runs in a test, and the limit is 100 without room. About 90 new browser tests: every demo by hand, the films on the cards, what a visitor gets when a part breaks, weak devices, Safari without an idle moment, printing. They found that the 3D world drew once more on a page that was already gone and reported a fault that was none. Code that could never run is gone: a picture for projects without a demo, a path for less motion in the 3D scene, and guards that the types make needless. 69 deliberate mistakes, all noticed | None: written from what a visitor can do | `tests/`, `scripts/near.mjs`, `scripts/mutants/`, `scripts/health/` |
| 1 Jan 2027 | After Back, Forward or loading again the page stands where the reader left it. The blog, both posts and all projects are shared under their own title, words and address. The search demo shows the true 210 and 55 ms, and every step adds up. The footer says 2027 | `tdd` | `components/journey/follow.ts`, `lib/journey.ts`, `lib/site.ts`, `components/play/JobDemos.tsx` |
| 1 Jan 2027 | Repairs after two reviews. The keyboard is never lost: a box with the keyboard inside does not turn, and a busy button stays a button. There is one resume for the whole site: Back closes it, and it stays open when the 3D world gives up. A low, wide window like 1024x600 shows every chapter whole above the bar. Large text, the colours of the device and a browser without scripts all work. The sign on the chest leaves the footer links free | `tdd`, `agentation-self-driving` | `components/resume/`, `components/world/scene.css`, `components/sections/hero.css`, `app/page.tsx` |
| 1 Jan 2027 | After a jump to a section the page no longer pulls back a reader who scrolls on without a wheel, a touch or a key, as a screen reader does. Next in the guide does not glide for someone who wants less motion | `tdd`, `accessible-animation` | `lib/journey.ts` |
| 1 Jan 2027 | The home page no longer changes its height while someone reads it: a weak phone, a slow connection or someone who saves data has the plain page from the first paint, and the demo of my years keeps the room of its longest sentence | `tdd`, `fix-layout-shift` | `components/world/OneWorld.tsx`, `components/harbour/harbour.css`, `components/play/JobDemos.tsx` |
| 1 Jan 2027 | A direct link to a place on the page of the AI Video Studio, such as #film, always gets there. GSAP measures the page only when the scrolling is over | `tdd`, `gsap-scrolltrigger` | `lib/gsap.ts` |
| 1 Jan 2027 | One formatter, Prettier, writes all our code in one form, 120 wide. The built pages are the same to the last letter. A commit formats its own files, and the check stops anything else. Comments that give a reason stand right above the line they are about, a comment between a selector and its block is refused, and every rule is also proven on formatted code | None | `.prettierrc.json`, `.prettierignore`, `.githooks/pre-commit`, `.git-blame-ignore-revs`, `eslint-rules/` |
| 1 Jan 2027 | Speed, first block: old against final measured with 5 runs a side, the opening no longer stops on a slow computer, the menu and the guide move without React, each page gets only its own styles. Nothing looks different | `benchmark-checklist` | `docs/SPEED.md`, `components/lighthouse/world/night.ts`, `components/layout/Navbar.tsx`, `components/journey/Guide.tsx`, `components/play/*.css` |
| 1 Jan 2027 | When the code of a part gets lost on a bad connection, the part says "This part did not load." and "Try again" brings it back in its place, without a new page and without a jump. Before, one lost file left every button of the home page dead and nobody heard of it. Now the words stay, each chapter says so, and our log gets one line | `tdd`, `accessible-animation` | `lib/lost-files.ts`, `components/ui/again.tsx`, `components/ui/Safe.tsx` |
| 1 Jan 2027 | Speed, second block: GSAP is no longer in the first load of any page, 43 KB less code. The opening and the entrances move on the same curves as before, compared frame by frame | `gsap-scrolltrigger` | `lib/soften.ts`, `lib/entrance.ts`, `components/lighthouse/flight.ts` |
| 1 Jan 2027 | The lighthouse is sharp on a phone: 2 points for each point of the page instead of 1.25. The world measures what the phone can carry before anyone sees it, gets softer when pictures come late and sharp again when there is room, with three tries at most | `agentation-self-driving` | `lib/sharpness.ts`, `lib/scene.ts`, `components/lighthouse/lantern.ts` |
| 1 Jan 2027 | A suggestion for upright screens only, the owner decides: the first words leave before the lamp is there, results stay until the camera moves on, more light on rock and grass, and the third shot looks down from the other side, so the cottage is not under the words | `agentation-self-driving` | `components/lighthouse/results.ts`, `components/lighthouse/world/world.ts` |
| 1 Jan 2027 | The words of a star in the sky stay whole on a phone. They find a place inside the screen, above the guide bar, and off the tower where there is room | `agentation-self-driving` | `components/play/highlights.css`. Gone on 2 Jan, with the stars |
| 1 Jan 2027 | The browser tests wait less and check the same. The sign of the chest no longer lies 12 pixels over the links of the footer in a window 800 high | | `tests/e2e/3d.e2e.ts`, `tests/e2e/site.ts`, `components/world/scene.css` |
| 1 Jan 2027 | Five additions to the night, and a camera that glides. The real stars of a late February night that turn with the hours, a Milky Way, swell that bends around the islands, a harbour wall with lamps, a thundercloud with surf, and birds at sunrise. The sun now comes up in the east, beside the tower. They leave first when a device is slow. Ideas only from Strada, Cinetic, Komorebi, Claude of Duty and Golden Temple, no code taken. The stars come from the Yale Bright Star Catalogue | `design-taste-frontend`, `agentation-self-driving` | `components/lighthouse/world/extras/`, `components/lighthouse/world/way.ts` |
| 1 Jan 2027 | What is better now feels better: a race of one search, machines that are on for nothing or off, ten lamps that stay lit while a search moves, and results as dials, squares and sheets instead of bars. 80 percent no longer looked like all of it | `design-taste-frontend`, `agentation-self-driving` | `components/play/Race.tsx`, `Machines.tsx`, `Move.tsx`, `Proof.tsx` |
| 1 Jan 2027 | Less grass from far away: 165,000 triangles fewer at the projects, the harbour and the storm, 57,000 fewer at sunrise, and the pictures stay the same. Tufts sink into the ground one after the other, so nothing jumps | none | `components/lighthouse/world/grass.ts` |
| 1 Jan 2027 | No rectangle in the 3D picture any more. The keyboard gets a round mark on the sign of the chest and on the names of the ports, white beside dark, so it can be seen on the night and on the sunrise. Who came with the mouse or a finger gets no mark | `agentation-self-driving` | `components/resume/sheet.ts`, `components/resume/chest.css`, `components/play/voyage.css` |
| 1 Jan 2027 | Every project page is on board that project's ship from the harbour: eight still pictures of the real 3D world, made on this Mac by a renderer of our own. Each ship carries one thing that stands for a fact on its page, such as 28 lamps for 28 apps. The way back leads to the harbour | `3d-website-builder`, `frontend-atlas`, `agentation-self-driving`. Way of working from Athenaion | `docs/WORLD.md`, `scripts/render.mjs`, `scripts/render/`, `components/projects/Aboard.tsx`, `public/world/` |
| 1 Jan 2027 | The blog is the keeper's room in the lighthouse: his desk at night, with the harbour behind the wet window. A post begins on an empty page of the logbook, and below it stays as calm as before | `3d-website-builder`, `frontend-atlas`, `agentation-self-driving` | `components/blog/`, `scripts/render/keeper/`, `scripts/render/indoors.mjs`, `docs/WORLD.md` |
| 1 Jan 2027 | The demos on the project pages become stories: a person, a problem, one press, and a surprise. A screen of the product stands in front of what it is about, and the picture leads. Two ads and the hats that came back, six cold mugs in a café, one bill that is too long, two photos of a dog, three answers on the scales, five lamps for one goal, a power cut at step five, and a lamp that only opens when you press. Under Integrations all 28 apps, small and quiet. Every project page is lighter than before | `stageshow`, `design-taste-frontend`, `taste-copywriting`, `agentation-self-driving` | `components/demos/Tale.tsx`, `useStory.ts` and one file for each story, `components/projects/Apps.tsx` |
| 2 Jan 2027 | The page not found lies in the fog: the small boat of the home page drifts before dawn, and the light of the lighthouse shows the way home | `3d-website-builder`, `frontend-atlas`, `agentation-self-driving` | `app/not-found.tsx`, `app/not-found.css`, `scripts/render/adrift.mjs`, `docs/WORLD.md` |
| 2 Jan 2027 | Five places of the last review. The photos of IntentFlow are whole at every width and carry their names on one line. Gulls have bent wings and a short body, because straight ones had four points like the stars to be found. Each number stands beside its picture on a tablet too. The name of the terminal can be read, and two small links can be pressed with a finger | `agentation-self-driving` | `components/demos/photos.css`, `components/lighthouse/world/life.ts`, `components/play/proof.css` |
| 2 Jan 2027 | The words of the whole site, 40 rows approved by the owner: shorter, plainer, each term explained in passing, one name for one thing. Three sentences that were not true are right now. The handling of words with a hyphen in titles is gone, because no title has one any more | `unslop`, `taste-copywriting` | `content/`, `lib/jobs.ts`, `components/demos/tours.ts` |
| 2 Jan 2027 | Resume stands in the phone menu like every other entry. From the menu it leads to the chest at sunrise, and the chest opens by itself within two seconds. With less motion or without the 3D world it opens at once, as before | accessible-animation, mobile-native, agentation-self-driving | `components/resume/walk.ts`, `ResumeLink.tsx`, `Navbar.tsx` |
| 2 Jan 2027 | A closed resume can be opened again at once. In a low, wide window the sign of the chest no longer lies on the links of the footer. The integrations are called what they are, the work of a team | None | `lib/on-top.ts`, `contact.css`, `GraphSection.tsx`, `integrations.md` |
| 2 Jan 2027 | On a phone connection the page can be seen about 1.6 s before its buttons work, and a press in that time was lost. Now the last one is remembered, shows at once, and is done when the page is awake | benchmark-checklist, principle-explain-the-number | `lib/early-press.ts`, `Awake.tsx`, `app/layout.tsx` |
>>=======

## The design rules

| What | Rule |
| --- | --- |
| Where | All names are defined once in `app/names.css`. Every style file writes that name, such as `var(--radius-card)` |
| Text sizes and line heights | 12/16 `--text-xs`, 14/24 `--text-sm`, 16/24 `--text-base`, 20/32 `--text-xl`, 24/32 `--text-2xl`, 32/40 `--text-3xl`, 40/48 `--text-4xl`, 56/64 `--text-5xl`, and 96/104 `--text-6xl` for the name on the first screen. Always with its line height, and its letter spacing if it has one: `--text-xs--line-height`, `--text-xs--letter-spacing` |
| Weight | 400 `--font-weight-normal` for reading, 600 `semibold` up to size 20, 700 `bold` from size 24 |
| Spacing | Steps of 8, with 4 and 12 for small things. The number counts in fours: `--spacing-4` is 16 |
| Corners | 8 `--radius-small`, 16 `--radius-box` inside a card, 24 `--radius-card`, 32 `--radius-stage`, fully round `--radius-full` for buttons |
| Times | 200 `--time-fast` colours and presses, 300 `--time-normal` small things that arrive, 400 `--time-slow` boxes that move, 700 `--time-long` journeys. Loops, waits and anything over a second keep their own |
| Easings | `--ease-out-strong` to arrive, `--ease-in-out-strong` to go from one place to another |
| Layers | `--layer-sky`, `--layer-bar`, `--layer-guide`, `--layer-menu`, `--layer-skip`. Inside one component, numbers up to 10 |
| Shadows | `--shadow-edge`, `--shadow-edge-gold`, `--shadow-edge-gold-soft` thin lines, `--shadow-shine` upper rim, `--shadow-card`, `--shadow-button`, `--shadow-pane` the rim of a solid pane, `--shadow-chip` small glass on open water, `--shadow-float` above the page, `--shadow-glow` chosen |
| Screens | Each has a name in `lib/screens.ts`: phone, tablet, desktop, low window, phone on its side and a few more. A style file types the same condition, because a media query cannot read a variable |
| Height | Buttons 48, small choices 40 |
| Colour | Night blue behind, gold for the chosen or guiding thing, blue for the main action, green good, red bad. Words: `--text-primary`, `--text-soft`, `--text-quiet`, `--text-muted`, from strong to weak. Light demo screens use the `--paper` colours |
| Dates | 1 Mar 2026, and "May 2025 to now" |
| Words | Short, and clear to someone who does not write code |

## When something breaks on the live site

1. **Go back first.** In Vercel, open the project and choose Instant Rollback. The version before is live again at once, without a build. On the free plan only the version just before can be chosen.
2. **Then look.** Search the Vercel logs for `[problem]`. Each line says what went wrong, where in the code, on which page, and whether it was a phone. The free plan keeps logs for only 1 hour and Pro for 1 day, so look soon. This is not a history.
3. **Fix it, and publish again.** After a rollback Vercel does not switch to new versions by itself until you promote one.

**Left out on purpose**

| What | Why it is not worth it here |
| --- | --- |
| Feature flags | They let a team hide unfinished work or switch a part off without publishing. Here one person publishes each change when it is ready, and nothing is half finished on `main`. Each flag would add a second version of the page to test |
| Canary releases | They show a new version to a few visitors first and compare the errors. That needs many visitors to say anything. A portfolio has too few, and one of them may be the recruiter who matters |
| Tracing | It follows one request through many services to find the slow one. These pages are made once, during the build. There is no database and no second service, so there is nothing to follow |

Instant rollback covers most of what flags and canaries are for: a bad version is gone in seconds. It does not notice the problem for you. That is what the checks before publishing and the `[problem]` lines are for.

## Where things stand

**Done**

- Night harbour for skills: ranked ships, readable crates, and a plain list for weak phones
- 3D lighthouse that visitors steer, sea chart of my career with 3D logos
- Results as stars in the sky
- A one-minute trip through the page, with a boat that shows where you are and what comes next
- Strict checks written from past bugs, which also stop a bad build
- Something to play with on every project and both posts, nine demos on the home page
- Problem, idea and result in three sentences on every project
- Speed is measured on the live site as well as on my own computer, because the first can hide a slow start

**Still to do**

- Test on a real phone and in Safari
- The guide bar lies over links where the page stops at "Shall we talk?". Seen with `ONLY=land bun run scroll` on 1 Jan 2027:
  - 1024 and 1300 wide: over LinkedIn in the footer at 500 and 501 high. Free at 560, 620 and 700
  - 800 wide: over LinkedIn and GitHub in the panel at 500 and 501, over GitHub at 560, over the links of the footer at 620 and 700
- Tests for five parts that nothing checks, the most harmful for a visitor first:
  1. What shows when a page or a part breaks (`components/ui/Safe.tsx`, `app/global-error.tsx`). If this fails too, the page is empty
  2. A 3D scene that gives up on a slow phone, or when the graphics chip stops (`lib/scene.ts`). It could stay black
  3. Giving memory back after leaving a page with 3D (`components/lighthouse/world/clear.ts`). Phones get slow or drop the scene
  4. The buttons in Architecture, also "What if" (`components/graph/SystemFlow.tsx`)
  5. The films on the project cards (`components/projects/ProjectCard.tsx`, `components/stageshow/ProjectScene.tsx`)

**Agreed order (1 Jan 2027)**

1. Look at the 3D home page together, then publish it
2. One way to use effects, everywhere
3. Stricter types, and every mistake that happened twice gets a check
4. Every line runs in a test. Then 100% is a fixed limit: one line without a test stops the push
5. One choice button, one picture part, one motion library, less code in the browser, each held by a rule
6. Speed, as far as it goes without changing the look
7. One formatter
8. Version 2: project pages, blog and "page not found" join the world, as light still pictures

**How a change is made here**

1. Pick the skill from the table above and read its rules first
2. Build it on the local site with `bun run dev`
3. Look at it with Agentation, and repair every note
4. Try to break it: open each page directly and also from the home page, tiny phone, keyboard only, going back half way, reduced motion
5. `bun run check` after every change, then `bun run ci` and a speed test on the built site
6. Add a line to the change log, then publish

