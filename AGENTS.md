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

Run `bun run check` after each change and before every commit. It runs TypeScript (`bun run typecheck`), the formatter (`bun run format:check`), the rules, the search for dead code (`bun run dead`) and for what is written twice (`bun run twice`). `bun run build` runs the rules too, so
a change that breaks one cannot be published. It takes a few seconds. The rules in
`eslint-rules/` come from bugs that really happened here: each message says what is wrong, why it
matters with the commit that fixed it, and what to write instead. Follow the message. Do not switch a
rule off to get past it; if a rule gives wrong advice, change the rule.

**One form for all files.** Prettier writes them: `bun run format`, in about a second. A commit does it for the changed files by itself, so never
line anything up by hand. The kit, texts and JSON stay as they are (`.prettierignore`). Three things to know:

- A reason such as `/* by hand: … */`, `// by class: …` or an `eslint-disable-next-line` stands on its own line, right above the one line it is
  about. It covers one style rule, not several.
- A text in JSX that ends in a space before a tag is written as `{"Read and try it "}`. Otherwise the formatter makes two pieces of it, and the built page changes.
- `git blame --ignore-revs-file .git-blame-ignore-revs <file>` looks past the commit that formatted everything.

Is your branch older than that commit, `F` in that file? Do it in four steps, and no line is lost: `git merge F^`, then `bun run format` and commit,
then `git merge -s ours F` (your files are formatted already), then `git merge main`.

**Engines and views.** Code that moves things on every frame, presses buttons or scrolls the page is an
engine. It lives in a plain `.ts` file, knows nothing about React, and gives back a way to stop it.
Components stay declarative: they hold state, render it, and start or stop the engine in one effect.

| Engine | What it drives |
| --- | --- |
| `lib/scene.ts` | Every 3D scene: loading, pausing, sharpness, giving up politely |
| `components/lighthouse/lantern.ts` | The one 3D world behind the home page: reads the page, moves the world, rests when nothing happens |
| `components/world/boxes.ts` | The light of the world on the boxes: the moon or sun on their edge, the passing beam, storm and sunrise |
| `components/world/course.ts` | Which chapter the world shows at each place of the scroll |
| `components/lighthouse/flight.ts` | The opening: the camera, and what is visible at each place of the scroll |
| `components/lighthouse/leading/helm.ts` | The hand on the near light of the opening, and the place of the first result |
| `components/lighthouse/last-light.ts` | At sunrise the lamp goes out, and its light comes into "Email me" |
| `components/lighthouse/flat.ts` | The flat lighthouse for weak devices |
| `components/harbour/pier.ts` | The names over the ships |
| `components/demos/player.ts` | "Play it for me" |
| `components/journey/trip.ts` | The guided trip through the page |
| `components/journey/rudder.ts` | The boat on the course line: dragging it, a press on the line, and the arrow keys |
| `components/journey/hold.ts` | Keeps the reader at the same place when the window changes size |
| `lib/on-top.ts` | What lies over the page, such as the resume and the phone menu: the keyboard stays inside and comes back, and Back closes it |
| `components/resume/sheet.ts` | Opening and closing the resume |
| `components/resume/walk.ts` | The way from the menu to the chest, before the resume opens by itself |
| `components/play/glide.ts` | The boat sailing from port to port |
| `lib/spring.ts` | Anything that follows the visitor as if it hung on a spring. It moves the three below |
| `components/layout/drop.ts` | The phone menu coming down and going away |
| `components/layout/light.ts` | The light that glides from link to link in the menu |
| `components/projects/tilt.ts` | A project card leaning towards the mouse |

An engine may use types from React, but not React itself or a component. A `.ts` file
that uses React is a hook: name it `use….ts`. A component may not have a loop that asks for the next frame.

**What starts must stop.** Keep every timer, observer and listener in a variable or a ref, and undo that
same one in the function the effect returns. This is also true for a timer that starts in a click handler.
Every 3D scene ends with `clear(scene)` and then `renderer.dispose()`.

**Which effect for which job.** Use the shared hook. Two rules stop a new copy, and an effect without a list.

| Job | Use |
| --- | --- |
| Is it on the screen? | `useInView` |
| Start when it comes into view, stop when it leaves | `useWhileInView`, in `hooks/useInView.ts` |
| Something every few moments, or once after a while | `useTimer`: `start(ms, tick)`, `once(ms, then)`, `stop()` |
| How wide is it? | `useWidth` |
| Follow the scroll or the window size | `useScroll` |
| Let the old content fade out before the new one comes | `useTurn` |
| Move, measure or draw in its own way | An engine in a `.ts` file, started in one effect |
| Listen to a key | `useEffect` by hand, with a list and a way to stop |

**Scroll scenes.** What is visible follows from where the page is. An animation that holds on to elements goes on
moving the old ones after React has swapped them. Write numbers on the section and let the styles read them, like
`components/lighthouse/flight.ts` and `components/sections/hero.css`. In such a number write `visible`, never
`inherit`: that word empties a CSS variable. In development a live edit does not start effects with a `[]` list again.

**One world.** The home page has one 3D scene and one canvas, `components/world/OneWorld.tsx`, fixed behind everything. The night is
one lap around the lighthouse; places are in `components/lighthouse/world/places.ts`. A section never draws in 3D itself: it says what
the visitor chose with `tell({ … })` from `components/world/orders.ts`. `useWorldMode()` says whether the world is there; on "flat" the
page has to be complete without it. A weak device gets that mark before the first paint, and React hears of it later: so what gives a part its height
asks in CSS, `body:has(.world[data-world="flat"])`, and never `useWorldMode()`. Everything after the map loads later, in `world/night.ts`: keep it out of `world/world.ts`.

**Leading lights.** The opening is steered: a small light on a rock has to stand below the lamp of the tower, as in a real harbour. `components/lighthouse/leading/`
has the three pairs (`marks.ts`), the camera that keeps both lights between the menu, the words and the bar (`pilot.ts`), what lights up (`lights.ts`), and the
hand on the page (`helm.ts`). Three promises: scrolling alone shows every result, nothing ever holds the scroll, and where there is no room for two lights nobody
is asked to steer. The camera of the opening is `world/opening.ts`. After a change there run `bun test tests/logic/leading.test.ts`: it sails through five screens in a second.

**More to look at.** What the picture is whole without lives in `world/extras/`: stars, swell, harbour wall, storm cloud, birds. Each says where it
belongs (`here`) and how much of it is there (`show`, nothing drawn at 0). It fades, brings no real light, and no words depend on it. The list begins
with the dearest: that one leaves first on a slow device, before the picture gets softer. In no chapter more than 6 draw calls and 20,000 triangles;
`tests/logic/extras.test.ts` counts them. North is where the opening looks, the sun comes up in the east, and the hours are in `extras/hours.ts`.

**The demos are stories.** A person with a problem, one press, a surprise, an end you can see. `useStory()` tells one from top to bottom (`show`, `wait`, `ask`), and
`<Tale>` frames it: a screen of the product in front of what it is about. Say only what the project page says it can do, and say that the story is made up. Nothing
changes its height while it plays, and on a phone the picture and the button fit on one screen. Each has its words in `tests/e2e/stories.e2e.ts` and its guided run in `tours.ts`.

**Better has to feel better.** A time is never shown as a growing bar. What is better is shown as done first, calmer or emptier, and a share shows what
is missing as well. Cover the words and look for two seconds: does the picture say the same as the sentence? See `Race.tsx`, `Machines.tsx` and
`Proof.tsx` in `components/play/`.

**For everyone.** The words of a page come with the page: no `loading.tsx` and no `next/dynamic` around words, or someone without scripts sees
nothing. A button that is busy is `<Button busy={…}>`, never `disabled`: the browser takes the keyboard away from a disabled one. What turns by
itself stops when the keyboard goes inside. There is one resume, `components/resume/Resume.tsx`; a link only asks for it with `tell()`.
The place of the reader is kept with the address in `components/journey/follow.ts`, so Back returns to it.

**Pages beside the home page.** They show the same world as still pictures, and load no 3D. `docs/WORLD.md` is the measure: one night, one light, and nothing
on board that the page does not say. A new project needs a ship: add it to `scripts/render/places.mjs` and `components/projects/ships.ts`, draw it with
`busy run browser:2 -- bun run render <place> 2880x1800 110 <picture.png>` (again and again until it is done: it goes on where it stopped), and save the
sizes with `bun run render:sizes`. A change in `components/harbour/ship.ts` or `world/island.ts` does not change the pictures by itself. Words lie only on quiet water.
Such a picture is `<Scene>` from `components/ui/Scene.tsx`, and the words on it get the class `sn-words`. The blog is the keeper's room (`scripts/render/keeper/`), and a
new post needs nothing: it begins on the same empty page of the logbook.

**Boxes are night glass.** A new box on the home page gets the class `box` and `<Lit />` from `components/world/Lit.tsx` as its first child, and no
background, line or shadow of its own. `over` is for a box that lies on other words, `fit` for one whose content changes height. Small things, such as tabs, take
`var(--glass-chip)` with `var(--shadow-chip)`; pages without the world take `var(--pane)` with `var(--shadow-pane)`. No `backdrop-filter` over the
world: it moves on every frame. The resume stays paper. When a box changes its content, the old words go first: `box-each` when every content is
in the page, or `box-one` with `useTurn()` when it is replaced.

**Places on the home page.** Every chapter opens with a `.scene`: the title just below the menu, and a first view that fills the room
above the guide bar. All places and sizes are in `components/world/scene.css`; what a box is made of is not. `data-view` marks the
free part of the picture, and the camera puts the tower and the boat there (`rooms` in `course.ts`, `rest()` in `world.ts`). `data-rest` marks
the card where the trip stops a second time on a phone. Two parts that change each other, like the map and its card, are seen together.
After a change of place or size run `bun run scroll <address> <folder> 390x844t 1440x900` and look at the pictures, not only at the list.

**Engines and the page.** The component gives the engine its elements when they are ready, like `readyToBeLit()`. The engine first reads all
sizes, then writes. `bun run test:dev` finds a server and a browser that made different pages.

**When something breaks.** Put `<Safe>` from `components/ui/Safe.tsx` around anything that loads later or draws in 3D,
so it fails alone. With `say` the reader gets a sentence in its place; without it a picture just stays away.
A part that a visitor would miss is asked for with `again()` from `components/ui/again.tsx`, inside `next/dynamic`: then its `<Safe>` says "This part
did not load." and "Try again" brings it back in its place. Give that `<Safe>` a `room`, a name of its own, so the page keeps its height.
A press before React is there is kept by `lib/early-press.ts` and done when the page is awake. A new button that opens or switches something
and stands on a first screen goes into its list `MAY`; never one that leaves the page or sends.
The files that come with the page itself are watched by `lib/lost-files.ts`: one lost file leaves every button dead, and React says nothing.
In a `catch` that hides one of our own mistakes, call `report(error)` from `lib/report.ts`: it writes one line to the
server log, marked `[problem]`. For something that must always be true, use `holds(ok, "what is wrong and where to fix it")`
from `lib/invariant.ts`: it stops in development and in tests, and only reports for a visitor. Use it where a mistake
would pass in silence, not everywhere. Never put what a visitor typed into a message.

**Can something be missing?** Ask this first. Then there is one way to write it.

| Situation | Write this | Not this |
| --- | --- | --- |
| It is normal that it is missing | `card?.offsetHeight ?? 0` | `card!.offsetHeight` |
| It must be there. Without it a visitor would see an empty place | `if (!holds(card, "Voyage.tsx needs a card")) return;` | `card?.focus()`, which hides the fault |
| It can never be missing | `card.focus()` | `card?.focus()` |
| One item of a list that may be too short | `const first = list[0]; if (!first) return;` | `list[0]!` |
| One item of a list that is never empty | `const TABS: Filled<string> = ["A", "B"]; itemAt(TABS, at)` | `TABS[at] as string` |
| Every item of a list | `for (const [i, item] of list.entries())` | `for (let i = 0; …) list[i]` |
| An option that may be given nothing | `next?: Stop \| undefined` | `next?: Stop`, then `next={undefined}` |

**What is it really?** Never claim a type. Let the code find out.

| Situation | Write this | Not this |
| --- | --- | --- |
| Data from outside: a file, a request | `const sent: unknown = JSON.parse(text); if (!isGroup(sent)) return;` | `JSON.parse(text) as Report` |
| What was pressed | `if (e.target instanceof Element)` | `e.target as Element` |
| A variable for the styles, or an event of our own | `style={{ "--i": i }}`. New ones go into `lib/dom.d.ts` | `{ … } as CSSProperties` |
| The points of a 3D shape | `shape.getAttribute("position")` | `shape.attributes.position` |
| It can change while you wait | `const stopped = () => signal.aborted;` and ask it again after `await` | asking `signal.aborted` once |

`Filled` and `itemAt` are in `lib/list.ts`, `holds` in `lib/invariant.ts`, `isGroup` in `lib/contract.ts`.

**Every rule, and what holds it.** A mistake happened twice? Take the first cure that works: 1. build it so that it cannot happen, 2. a type,
3. a lint rule that names what to use, 4. a test, 5. a sentence here, only for taste. Then add it to this table.

| Rule | Held by |
| --- | --- |
| No check is switched off, no limit gets weaker, no exception is new without the owner's yes | `bun run honest` |
| No claimed type, no missing item, nothing given to an option that may not have it | TypeScript, `no-unsafe-…` and `ban-ts-comment` |
| Engines apart from views, no server code or 3D in the first load of a page | `engine-in-view`, `layers`, `declarative-dom` |
| Engines are given their elements, and read before they write | `engine-is-given`, `read-before-write` |
| What starts must stop, and 3D gives its memory back | `effect-cleanup`, `scene-cleanup` |
| One hook for each job, and an effect says when it runs | `shared-effect`, `effect-says-when` |
| Scroll scenes keep up with React, the first words are visible at once | `scene-keeps-up`, `first-words-visible`, `hero.e2e.ts` |
| Less motion and weak devices | `motion-gate`, `gentle-video`, `trip.e2e.ts` |
| The server and the browser make the same page | `same-markup`, `bun run test:dev` |
| Lists keep their keys, no lonely 0, every picture has its size | `steady-keys`, `no-zero-shown`, `image-size` |
| Styles are imported where they are used, every class has one, and only cheap things are animated | `own-styles`, `cheap-motion` |
| Only our own CSS, no Tailwind | `own-css-only`, `own-styles` |
| No comment between a selector and its block | `whole-selector` |
| One set of names for colours, text, corners, space, times and widths | `shared-colour`, `type-scale`, `corner-scale`, `shared-step`, `real-variable`, `screen-widths` |
| Imports in one order and one way, events with a name | `import-order`, `named-events` |
| One part for our own small pictures: `<SmallPicture>` | `one-picture-part` |
| "use client" only where something needs the browser | `client-needs-browser` |
| One library for movement: GSAP, with CSS and `lib/spring.ts` beside it | `one-motion-library` |
| Only `lib/scroll.ts` scrolls the page | `one-scroller` |
| One row for choosing one of several: `<Choices>` | `one-choice-row` |
| My name, email, LinkedIn and GitHub come from `lib/address.ts` | `one-address`, `one-home.test.ts` |
| A number about my work that is told twice comes from `lib/facts.ts`, and the texts and the resume say the same | `one-fact`, `one-home.test.ts` |
| A time that a scene uses twice has a name at its top, such as `--step`. A time that code and styles share: the code hands it over, as `Showcase.tsx` does | `one-rhythm`, `one-home.test.ts` |
| A screen size is one of the list in `lib/screens.ts`, in styles and in `matchMedia` | `named-screen` |
| A paint that two things in the 3D world wear is in `world/paints.ts`, a colour of the page for where no style can be read in `lib/site.ts` | `one-paint`, `one-home.test.ts` |
| One name for one value, and a variable gets its first value once | `one-name`, `real-variable` |
| Everything in a style file of ours stands inside `@layer parts { … }`. Only `app/calm.css` stands outside, for less motion, the colours of a device and a press that came too early, so it wins by itself. Nobody writes `!important` | `in-layer`, `important-reason` |
| No file grows without an end: 400 lines of code, 600 of styles, and a ceiling of its own for seven older ones | `file-size`, `scripts/health/limits.json` |
| Everything one presses is `<Button look="main, second, line, round">`. Filled gold is the lamp that is on: one main button at a time. A look of its own needs a reason | `one-button`, `one-lamp` |
| Who lies on top has a name: `var(--layer-behind)`, `-front` and `-over` inside a part, `-bar`, `-guide` and `-menu` over the page | `named-layer` |
| Everything gives way in one way: `transform: var(--press)` together with a colour, such as `var(--pressed)` | `one-press` |
| Every state of a button can be seen and read, a press also without movement: it changes the colour. A rule from outside about a shared part goes into `:where( )`, or it beats the mouse and the press | `buttons.e2e.ts` |
| The words of a link to a page of this site come from `LEADS` in `lib/links.ts`: one page, one name | `link-words` |
| Words have four whites: `--text-primary`, `-soft`, `-quiet`, `-muted`. Filled gold behind words is the main button alone; a line, a lamp or a knob may be gold | `word-colour`, `lit-button` |
| A busy button keeps the keyboard: `<Button busy>` | `busy-button` |
| One part for what is folded away: `<Fold>` | `one-fold` |
| Links to a section are `/#about`; no long dashes, no "Click", no old names in the words | `section-links`, `house-words`, `links.e2e.ts` |
| One form for all files, and nothing kept out of it | `bun run format:check`, the commit hook, `bun run honest` |
| Nothing unused, nothing twice, no name in a text that leads nowhere | `bun run dead`, `bun run twice` |
| The resume says what the PDF says, and every icon is the same drawing | `bun run check` |
| The resume prints whole, on two sheets | `resume.e2e.ts` |
| The page is whole without 3D, and when something breaks | `3d-trouble.e2e.ts`, `flat.e2e.ts`, `trouble.e2e.ts` |
| A press before the page is awake is not lost, and is done once | `early.e2e.ts`, `early-press.test.ts` |
| A lost file is told to the reader and to us, and can be asked for again | `trouble.e2e.ts`, `lost-files.test.ts` |
| Every line of our code runs in a test | `bun run coverage`, in the push |
| Every field in `content/` is right | `lib/contract.ts`, in the build |
| Fonts come from the project | `no-restricted-imports` |
| Words can be read, nothing lies on top of them, one content at a time in a box | `3d.e2e.ts`, `scroll.e2e.ts`, `boxes.e2e.ts`, `bun run scroll` |
| The words of every page are as agreed | `calm.e2e.ts` |
| Tests look at a result, wait for the thing itself and all run | `eslint-rules/tests.mjs` |
| Tests notice a break | `bun run test:mutants`, before a release; that each mistake still fits the code, a quick test |

**The owner's yes.** You want a new exception or a weaker limit? Usually you can repair the cause instead. If not:

1. Show the owner the exact line that `bun run honest` prints, and wait.
2. Only after their yes, put it into `scripts/honest/agreed.json`, and `Agreed-by-owner:` with that line into the commit message.

An agent never writes that line by itself, not for another agent either. A yes to one line is no yes to another.

**Held by nobody.** You have to think of these yourself, and look:

- `<Safe>` around what loads later or draws in 3D.
- A picture with new content gets a new file name, because browsers keep the old one for a day.
- Every chapter stays smooth on a slow phone. `bun run bench` measures it on a quiet computer, and `bun run health` says how old the numbers are.
- What is cut off or lies badly in the 3D picture itself, such as a boat cut in half by the edge.
- Every box on the home page is night glass, buttons are 48 high and small choices 40.
- Real facts only, in short plain words.
- Real phones and Safari.

**Content.** `lib/contract.ts` checks the top part of every file in `content/` during the build. A new field goes into
`lib/types.ts` and into the contract; TypeScript complains if you forget the second.

**Only our own CSS.** Every look stands in a style file beside its part, under a class that says what it is and not how it looks: `hero-words`, not `mt-6 flex`.
What all pages share is in `app/page.css`. There is no Tailwind, and a class that stands in no style file is a mistake.

**One set of names.** Every colour, text size, corner, space, time, layer and shadow is defined once, in
`app/names.css`, and every style file writes that name: `var(--panel)`, `var(--spacing-4)`, `var(--radius-card)`. There are three layers,
and no more: the scale, names by use, and a component's own variables where it really has a setting.

```css
/* Good */
.note { padding: var(--spacing-4); border-radius: var(--radius-box); color: var(--text-soft); font-size: var(--text-sm); line-height: var(--text-sm--line-height); }
/* Bad: nothing here follows when the site changes */
.note { padding: 16px; border-radius: 12px; color: rgba(235, 235, 245, .8); font-size: 14px; }
```

By hand is right for 0, 1px lines, percentages, widths and heights, loops, waits, and a negative margin that centres
something: half the width or height in the same rule. A part of a colour is `color-mix(in srgb, var(--gold) 30%, transparent)`. Another value in a drawing needs a reason
above it: `/* by hand: the paint of the lighthouse */`. The same goes for a size in em, and a colour with a name of its own needs
a comment that says what it is for. Media queries cannot read variables:
type a condition from `lib/screens.ts`. `bun run lint:fix` writes the names for you.

**How to find dead code.** Run `bun run dead`. It takes about two seconds, changes nothing, and is part of `bun run check`.
The first line is the verdict. Below it are short lists with file and line, and what to do: files, functions, types, packages,
style names and pictures nobody uses, parts imported but never shown, and code behind a condition that is always the same.

- "No other file imports it": take away the word `export` if its own file uses it. Otherwise delete it. Git remembers.
- Import from the file itself, never through an `index.ts` that only passes things on: it pulls extra code into a page.
- Write names in full in the code: `on ? "card-on" : "card-off"`. A name put together, like `card-${state}`, hides dead styles.
- Something must stay? Add it to `scripts/dead/exceptions.mjs`, with the reason. A line that is no longer needed is reported too.
- It cannot see conditions that depend on data, fields nobody reads, or two class names that never meet.

**How to see that everything is fine.** Run `bun run health`. It takes about 8 seconds and shows one line for each check:
Good, Look at this or Broken, with what to do. The first line is the verdict. It also prints the address of a page with a
map of the project, where every file that no test touches is red. Slow checks show their last result, and say so when the
code has changed since. `bun run health --full` runs those too, in about five minutes. It waits for its own turn with `busy`,
so do not put `busy run` in front of it.

| Check | What it catches | A real example from here |
| --- | --- | --- |
| Types | A part that gets the wrong kind of thing | `SectionWrapper` passed on an option that had done nothing for months |
| Rules | Mistakes that happened here before | Builds that failed whenever Google Fonts was slow |
| Quick tests | Wrong results in the logic | Ships that sail through each other |
| Browser tests | What a visitor would notice | The first words stayed on top of the career map |
| Coverage | Parts that no test ever runs | A drawn film on the project cards that nobody had ever tested |
| Mistakes on purpose | Tests that run, but would not notice | It lets a menu link work only on the home page, and a test must complain |
| Dead code | What nobody uses | The old career graph, six old logos and two packages |
| Written twice | A second version of what is already there | Reading a project and reading a post were the same 25 lines, twice |
| Packages | Code from others with a known security problem | None so far |
| Home page speed | A page that got heavy or slow | The first words faded in, so slow phones had to wait |
| Speed in numbers | Numbers in `docs/SPEED.md` that are too old, or not complete | The first comparison had three runs on each side and no range |

**Speed.** The numbers are in `docs/SPEED.md`, each with its range and its runs. `bun run bench` renews them on a site built with
`bun run build`; `--old <folder>` measures another version in turns, `--only "press|scroll"` a part, and `--beside` only what is counted, so others
can work meanwhile. Time counts only in quiet moments (load under 8, nobody else on `busy`), and it goes on where it stopped.
A change is faster only when no run of one side reaches the other side, with 5 runs each. `bun run speed` is the quick look at the home page.
What moves on every step of a scroll is written straight to the styles, never through React (see `Navbar.tsx` and `Guide.tsx`; a test counts it).
What follows the scroll uses `soften()` and a chapter comes in with `useEntrance`; GSAP is 43 KB and only for scenes that load later, like the film.
How sharp the world is drawn is decided in `lib/sharpness.ts`, for every device; judge it with touch switched on, or you see what a computer gets.
Long work in the 3D world awaits `breathe()` between its parts, or the page stops. Styles stand in front of the first words, so a part has its
own style file and imports only that. Before you try something for speed, look in `docs/SPEED.md` if it was tried already.

**Looking at the site: Agentation is the default.** To judge a page, or when something looks wrong, open it with
agent-browser, write notes on the page with Agentation (skill agentation-self-driving, but always headless: never take
the owner's keyboard), repair them, and report what happened to each note. The owner uses the same toolbar at the bottom
right of localhost:3000 and pastes the notes. Playwright is only for the automatic tests and for measuring many screen
sizes: what Agentation found and you repaired gets a test there, so it cannot come back.

Something is wrong? Start with the first line that says Broken, from the top: a wrong type often breaks the tests below it.
Something looks wrong on the site, but all is Good? Then a test is missing: find the part on the map, and write one.

*Coverage* counts the lines of our own code that ran in the quick tests, in the browser tests, or while the pages were built. It counts lines,
not every way through a line, and a line that ran is not a line that was checked: that is what `bun run test:mutants` is for. The limit in
`scripts/health/limits.json` has no room: one line without a test stops the push, and the message names it. Can a line never run? Then delete
it. Do not write tests that only repeat the code. Collecting is a switch, `COVERAGE=1`; without it, tests and builds are as always. Results are
in `.health/`, outside git and the site.

**Before you write something new.** Look in `docs/SHARED.md`: the list of what is already shared, made from the code. A date,
a check for less motion, "is it on screen yet": it is probably there. `bun run twice` takes about two seconds, is part of
`bun run check`, and finds what was written a second time, in the site, the tests, the scripts and the rules, also under other names. It names both
places, and the shared one to use if there is one.

- New or changed in `lib/`, `hooks/` or `components/ui/`? Write one sentence above it, then run `bun run twice --write` and commit the list.
- One way for each job: a row where one is chosen is `<Choices>`, a line that fills up is `<Track>`, what is folded away is `<Fold>`.
  Scrolling is in `lib/scroll.ts`, and "one step nearer to the goal" or "between 0 and 1" in `lib/smooth.ts`.
- After a merge conflict in `docs/SHARED.md`, do not repair it by hand: run the same command.
- Two that are alike by chance, or on purpose? Add both to `scripts/twice/known.mjs`, with the reason.
- It cannot see two functions that do the same thing in a different way. Only reading the list helps against that.

**Checks that run by themselves.** `bun run ci` runs everything on this computer in about a minute and a half and stops at the
first failure: `check` and `lint:proof`, then the build, then `test:dev` and `test`, then `test:e2e`, then `coverage`. `bun run hooks`
turns on two git hooks, once for all worktrees of a clone: a commit formats and checks the changed files, and a push runs
`bun run ci` on the exact commit. Vercel publishes a push to main at once, so that push hook is the gate. Never use
`--no-verify` on your own; it is for the owner, in an emergency. The bun and Node.js versions are set in
`package.json` only. A build must work without a network.

When the same kind of error keeps coming back in one file, do not patch it a third time. Ask whether
the code is in the wrong kind of file.

To take back one step of a big style change, run `node scripts/take-back.mjs <commit>`. `git revert` works line by line, and
trips over every commit from before the formatter.

After a new bug, add a rule for it and a case to `eslint-rules/history.test.mjs`, then run
`bun run lint:proof`. It checks every rule against broken code, most of it real code from history, and
against good code that must stay quiet. A rule without a case fails.

**Tests.** They live in `tests/` and run on this computer only, always without a window.

| Command | What it does | Time |
| --- | --- | --- |
| `bun run test` | The logic: ships, dates, content files, problem reports, the search for dead code | 3 s |
| `bun run test:e2e` | Builds the site and uses it like a visitor. `BUILT=1` skips the build, only if you just made it | 50 s |
| `bun run test:dev` | Opens every page on the development server, and fails when React complains | 15 s |
| `bun run test:near` | The quick tests, and only the browser tests that your change can reach. With everything committed, or with `main` behind it: all that your branch changed | 5 s and more |
| `bun run same main` | For a change that nobody should see: builds the older state and your files, and compares how every element looks and where every word stands. `--all` also phones, print and the 3D world. It waits for its own turn with `busy` | 30 s, all 4 min |
| `bun run test:mutants` | Makes deliberate mistakes in a copy, and shows that a test notices each | 9 min |

Run one part with `bun run test:e2e hero`. After changing words on purpose, run `bun run test:e2e calm --update-snapshots`
and read the difference in `tests/e2e/golden/`: it holds every word and number of every page. A new browser test imports
`test` from `tests/e2e/site.ts`, which also fails on any console error or missing file. Wait for something to be true, never
for a fixed time. For parts that play for long, let the page's clock run fast with `playUntil`. Do not raise the three
workers: more pages at once make the whole computer slow. After a new Playwright version, run
`node_modules/.bin/playwright install --only-shell chromium` once.

**When there are many tests.** They stay quick and easy to read when everybody keeps to this:

| Question | Answer |
| --- | --- |
| Which kind? | The lowest that proves it. Logic: `tests/logic`, in milliseconds. Needs a page: `tests/e2e`. Needs the graphics chip: `3d*.e2e.ts` |
| Which file? | One for each subject: `by-hand` what a visitor presses, `demos` the guided runs, `films`, `trip`, `links`, `resume`, `flat`, `trouble` what breaks |
| Same steps, other data? | One test over a list, as in `films.e2e.ts`. Same steps in two files: a helper in `site.ts` or `world.ts` |
| What do I run now? | After a change `bun run test:near`: the quick tests, and only the browser tests that your change can reach. Before a push everything runs by itself. Only when exactly this commit passed a full run less than 24 hours ago, the tests are not run again |
| How long may it take? | All checks before a push: 4 minutes on a quiet computer, or the push stops. `bun run health` names the ten slowest tests |
| It failed once and passed the second time? | Repair it the same day, or take it out and say what is unguarded now. There is no second try |
| The code of a part must not arrive, or a device must be weak? | `loseTheCode`, `slowFrames`, `loseTheChip`: break what a visitor could really meet, not our own functions |
| Too many? | A test that never notices a mistake which no other one notices can go |

**How to write a test.** Every test follows one pattern, and ESLint holds it (`eslint-rules/tests.mjs`):

```ts
import { expect, test } from "./site"; // the same visitor for every test, and any console error fails it

test("the highlights button opens the list, and Escape closes it", async ({ page }) => { // what a visitor gets, as a fact
  await page.goto("/");
  await page.getByRole("button", { name: "Work highlights" }).click();                    // find it as a visitor does
  const list = page.getByRole("region", { name: "Work highlights" });
  await expect(list.getByRole("listitem")).toHaveCount(7);                                // wait for what they see, and check it
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();
});
```

- Every test looks at a result. A helper that does it says so in its name, like `landsOn` or `openingIsGone`.
- Never wait for a fixed time or a quiet network. Wait for the thing itself, or let the page's clock run with `playUntil`.
- Opening a section, scrolling and playing a demo are in `tests/e2e/site.ts`: `jumpTo`, `bringUp`, `readDown`, `backToTop`, `demoOn`, `playUntil`. Do not copy them.
- Find by role, label or words. A section by its address, like `#about`. A class only with the reason above it: `// by class: the boat is a drawing`.
- No `if` or `try` that can step over a check. Is stepping over right? `// on purpose:` and the reason.
- `test.skip` needs a condition and a sentence. `test.only` never.
- Share the steps (open, scroll, press, wait) and the data, and look in `docs/SHARED.md` first. But every test must be readable alone: its name and
  what it expects stay in the test. Two short lines that look alike are better than a clever helper.
- Then break the code on purpose and see the test fail. For something important, add that mistake to `scripts/mutants/mistakes.mjs`.

The rules cannot see if a test checks the right thing, or a class in a list of names that is used later. Read it once more as the owner would.

**Resume.** The page shows words read from `public/assets/resume-new.pdf`. After changing the PDF, run
`bun run resume` (needs poppler). Do not edit `components/resume/resume.json` by hand.
