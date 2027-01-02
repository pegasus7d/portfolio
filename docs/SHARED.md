# What is already shared

Look here before you write something new. Made from the code by `bun run twice --write`, so do not edit it by hand: the
words are the comment above each function. Something shared that is missing here belongs in `lib/`, `hooks/` or `components/ui/`.

## For the site

| Name | What it does | File |
| --- | --- | --- |
| `GithubIcon` | The GitHub logo, in the colour of the words around it | `components/icons.tsx` |
| `LinkedinIcon` | The LinkedIn logo, in the colour of the words around it | `components/icons.tsx` |
| `Button` | Everything one presses, in one place: a button, or with `href` a link that looks like one. | `components/ui/Button.tsx` |
| `Choices` | A row of buttons where one is chosen. | `components/ui/Choices.tsx` |
| `Fold` | Something that is folded away until somebody asks for it. `title` is the line to press. | `components/ui/Fold.tsx` |
| `PlaySign` | The one set of signs for everything that plays | `components/ui/PlaySign.tsx` |
| `PageError` | For app/error.tsx and app/global-error.tsx, which Next.js sends with every page. | `components/ui/Safe.tsx` |
| `Safe` | Keeps a broken part from taking the page with it. | `components/ui/Safe.tsx` |
| `Scene` | The first screen of a page, filled with one still picture of our world. | `components/ui/Scene.tsx` |
| `SmallPicture` | A logo or a small picture from our own public folder. | `components/ui/SmallPicture.tsx` |
| `Still` | A large still picture of our world at the top of a page, made by scripts/render.mjs. | `components/ui/Still.tsx` |
| `again` | Put it inside next/dynamic, around the import, for a part that a visitor would miss: `dynamic(() => again(() => import("./Scales")))`. next/dynamic keeps a failure for ever, so the part would stay away until the page is loaded again. | `components/ui/again.tsx` |
| `wayBack` | How to ask once more for what is missing. | `components/ui/again.tsx` |
| `useAuto` | Starts a demo a moment after it comes on show, once `auto` is true. `start` may give back the way to stop it. | `hooks/useAuto.ts` |
| `useEntrance` | Brings the parts of a section in once, when the section comes on screen. | `hooks/useEntrance.ts` |
| `useWhileInView` | Starts something when an element comes into view. `start` may give back the way to stop it: that runs when the element leaves the screen, or the page. | `hooks/useInView.ts` |
| `useInView` | Is it in view? | `hooks/useInView.ts` |
| `useReducedMotion` | Follows the system setting live. | `hooks/useReducedMotion.ts` |
| `useScroll` | Calls `onMove` once at the start, and then whenever the page scrolls or the window changes size, as long as `on` is true. | `hooks/useScroll.ts` |
| `useSteps` | A picture that plays in steps, from 0 to `last`, one every `ms`. | `hooks/useSteps.ts` |
| `useTimer` | One timer, for a press or for an effect: `start` repeats, `once` waits. | `hooks/useTimer.ts` |
| `OUT` | As long as --time-out in app/names.css, and a test compares them: the old words are gone, then the new ones come | `hooks/useTurn.ts` |
| `useTurn` | For a box whose content is too heavy to keep twice: the old content stays until it has faded out, then the new one takes its place | `hooks/useTurn.ts` |
| `useWidth` | The width of an element, also after it changes. | `hooks/useWidth.ts` |
| `NAME` | Who I am, as it stands in every title | `lib/address.ts` |
| `EMAIL` | How to reach me. | `lib/address.ts` |
| `LINKEDIN` | How to reach me. | `lib/address.ts` |
| `GITHUB` | How to reach me. | `lib/address.ts` |
| `plainAddress` | An address as people write it: without https:// and www. | `lib/address.ts` |
| `getAllProjects` | Every project, the newest first | `lib/content.ts` |
| `getProjectBySlug` | One project with its text as HTML, or null | `lib/content.ts` |
| `getProjectSlugs` | The address of every project | `lib/content.ts` |
| `getAllPosts` | Every post that is not a draft, the newest first | `lib/content.ts` |
| `getPostBySlug` | One post with its text as HTML, or null | `lib/content.ts` |
| `getPostSlugs` | The address of every post that is not a draft | `lib/content.ts` |
| `isGroup` | Is it a group of fields, and not a list or a single value? | `lib/contract.ts` |
| `PROJECT` | The fields of a file in content/projects/ | `lib/contract.ts` |
| `POST` | The fields of a file in content/blog/ | `lib/contract.ts` |
| `agreed` | Gives the fields back with their type, or stops with every problem in the file | `lib/contract.ts` |
| `shortDate` | One way to write a date everywhere: 1 Mar 2026 | `lib/date.ts` |
| `REACT_STARTS` | Said by instrumentation-client.ts just before React starts: from then on React hears every press itself | `lib/early-press.ts` |
| `AWAKE` | Said by components/layout/Awake.tsx when React has taken over the page, so every button works | `lib/early-press.ts` |
| `keepPress` | On a phone connection a page can be seen more than a second before its buttons work, and a press in that time was lost. | `lib/early-press.ts` |
| `enter` | Hides the parts of an element, and brings them in one after another as soon as it comes on screen. | `lib/entrance.ts` |
| `FACTS` | Facts about my work that are told in more than one place. | `lib/facts.ts` |
| `inter` | Fonts live in the project, so a build never has to download them. | `lib/fonts.ts` |
| `jetbrainsMono` |  | `lib/fonts.ts` |
| `whenMotionAllowed` | For a scene with many steps, like FilmStory.tsx. | `lib/gsap.ts` |
| `whenIdle` | Runs something once the page has a free moment, and returns the way to call that off. | `lib/idle.ts` |
| `holds` | For something that must always be true, where a mistake would otherwise pass in silence. | `lib/invariant.ts` |
| `JOBS` | My degree and my jobs, oldest first: the order the boat sails in | `lib/jobs.ts` |
| `CHAPTERS` | The page as one night at sea. | `lib/journey.ts` |
| `SCROLL_SPY_IDS` | Sections the menu and the address follow | `lib/journey.ts` |
| `JOURNEY_EVENT` |  | `lib/journey.ts` |
| `dispatchJourney` |  | `lib/journey.ts` |
| `scrollToSectionId` | For a button that leads to a section. | `lib/journey.ts` |
| `restOf` | Where the page stands when a chapter has been reached. | `lib/journey.ts` |
| `chapterHere` | The chapter the reader is in: the last one whose top is above the middle of the screen | `lib/journey.ts` |
| `placeNow` | The place of the reader right now | `lib/journey.ts` |
| `isSettling` | True while a jump to a section is still finding its place | `lib/journey.ts` |
| `settleOn` | Demos above a section load late and push it down. | `lib/journey.ts` |
| `getPersonSchema` | Who I am, in the form search engines read | `lib/jsonld.ts` |
| `isLight` | A weak phone, a slow connection, or someone saving data. | `lib/light.ts` |
| `ask` | Sent to the browser as text as well, see OneWorld.tsx. | `lib/light.ts` |
| `LEADS` | The words of a link to another page of this site. | `lib/links.ts` |
| `itemAt` | The item at a place in a list. | `lib/list.ts` |
| `pairs` | Every item with the one after it: a, b, c gives a with b, and b with c | `lib/list.ts` |
| `swap` | Two items of a list change places | `lib/list.ts` |
| `heedLostFiles` | For the files that come with a page. | `lib/lost-files.ts` |
| `CALM` | What a visitor set on their device who wants less motion | `lib/motion.ts` |
| `wantsCalm` | True when this visitor asked their device for less motion. | `lib/motion.ts` |
| `whileMotionIsFine` | Runs something that moves only while motion is allowed. `build` gives back the way to undo it, for when that changes or the part goes. | `lib/motion.ts` |
| `keepOnTop` | For everything that lies over the page, such as the resume and the phone menu. | `lib/on-top.ts` |
| `penFor` | A square to draw on that is not on the page, for pictures made in code. | `lib/pen.ts` |
| `report` | Sends one line about a problem to our own server log (app/api/problem). | `lib/report.ts` |
| `canDraw3D` | A real graphics chip, or a processor pretending to be one? | `lib/scene.ts` |
| `runScene` | Runs a 3D scene: loads it shortly before it is needed, draws only while it is on screen, lowers its own sharpness to stay smooth, and gives up politely. | `lib/scene.ts` |
| `SCREENS` | The screens this site knows, each with one name. | `lib/screens.ts` |
| `TOUCH` | Used with a finger, whatever its size. | `lib/screens.ts` |
| `scrollPageTo` | Goes to a height of the page, in pixels from its top | `lib/scroll.ts` |
| `scrollPageBy` | Goes this many pixels further down, or up when it is less than 0 | `lib/scroll.ts` |
| `scrollToPart` | Brings the beginning of a part to the top, just below the menu | `lib/scroll.ts` |
| `onPage` | The nearest place the page can really be scrolled to | `lib/scroll.ts` |
| `gently` | For a move that the visitor should see. | `lib/scroll.ts` |
| `ROOM` | What one picture may cost, in milliseconds. | `lib/sharpness.ts` |
| `keepSharp` | Keeps a moving picture as sharp as the device can draw it. | `lib/sharpness.ts` |
| `firstSharpness` | How sharp to begin, from what one picture cost at the usual sharpness and at the most. | `lib/sharpness.ts` |
| `siteFrom` | Canonical origin for Open Graph, sitemap, robots, and JSON-LD. | `lib/site.ts` |
| `siteUrl` | The address of the site, without a slash at the end | `lib/site.ts` |
| `siteUrlObject` | The same, for places that want a URL and not a text | `lib/site.ts` |
| `oneLine` | What I do, in one line: for search engines, and for a phone that keeps the site on its home screen | `lib/site.ts` |
| `shared` | What a page says about itself, in the browser tab and when its link is shared. | `lib/site.ts` |
| `nightBlue` | Colours of the page for the places that cannot read a style: the browser bar, the manifest and the shared picture. | `lib/site.ts` |
| `wordsColour` | Colours of the page for the places that cannot read a style: the browser bar, the manifest and the shared picture. | `lib/site.ts` |
| `quietColour` | Colours of the page for the places that cannot read a style: the browser bar, the manifest and the shared picture. | `lib/site.ts` |
| `share` | A part of a whole, never less than 0 and never more than 1 | `lib/smooth.ts` |
| `smooth` | Goes from 0 to 1 while x goes from a to b, softly at both ends. | `lib/smooth.ts` |
| `slowEnds` | For a way that takes a fixed time: slow at both ends. `t` goes from 0 to 1. | `lib/smooth.ts` |
| `nearer` | One step nearer to a goal that may move, as quick on a slow screen as on a fast one. `step` is in seconds, and a larger `pull` is quicker. | `lib/smooth.ts` |
| `comeIn` | Quick at first and slow at the end: gone is the way that is done, 0 to 1. | `lib/soften.ts` |
| `catchUp` | The same, but much quicker at first. | `lib/soften.ts` |
| `soften` | Moves one number to its goal in a fixed time, and hands it to `draw` on every frame until it is there. | `lib/soften.ts` |
| `arrivesIn` | A spring that is there after this many seconds. `bounce` says how far it goes past its place, from 0 to 1. | `lib/spring.ts` |
| `spring` | Moves a few numbers as if each hung on a spring, and hands them to `draw` on every frame until they are at rest. | `lib/spring.ts` |

## For tests

The steps and the data that tests share. What a test expects stays in the test itself.

| Name | What it does | File |
| --- | --- | --- |
| `lowest` | The weakest contrast of any words inside a box, measured on the picture itself: the words are hidden for a moment, so what lies behind them can be seen. | `tests/e2e/contrast.ts` |
| `onEachScreen` | One test for each of these screens | `tests/e2e/pictures.ts` |
| `carriesItsWords` | The right picture has arrived, the words that lie on it can be read, and the page is not wider than the screen | `tests/e2e/pictures.ts` |
| `noteWhatRan` | With COVERAGE=1, writes down which lines of our code ran in the browser during one test. | `tests/e2e/ran.ts` |
| `PROJECTS` | The address of every project page | `tests/e2e/site.ts` |
| `POSTS` | The address of every blog post | `tests/e2e/site.ts` |
| `PAGES` | The address of every page | `tests/e2e/site.ts` |
| `MENU` | The links in the menu, each with the section it leads to | `tests/e2e/site.ts` |
| `test` | Every test uses this one. | `tests/e2e/site.ts` |
| `needsChip` | Skips a test about the 3D world on a machine without a graphics chip | `tests/e2e/site.ts` |
| `landsOn` | Waits until a section has been at the top of the screen, below the menu, for half a second. | `tests/e2e/site.ts` |
| `staysAt` | Waits until a part has stood at this height of the screen for half a second, give or take a few pixels | `tests/e2e/site.ts` |
| `standsStill` | Waits until a part has found its place. | `tests/e2e/site.ts` |
| `jumpTo` | Puts a part of the page on screen at once, without the smooth scroll | `tests/e2e/site.ts` |
| `playUntil` | Lets the page's own clock run fast until something is true, for parts that play for a long time. | `tests/e2e/site.ts` |
| `bringUp` | Puts a part that was already found in the middle of the screen at once | `tests/e2e/site.ts` |
| `solid` | How far a part has come up, from 0 to 1: it fades in together with everything around it | `tests/e2e/site.ts` |
| `resizeTo` | Gives the window another size, and waits until the page has heard of it. | `tests/e2e/site.ts` |
| `scrollToY` | Scrolls to a height of the page, in pixels from its top, and lets the page draw it | `tests/e2e/site.ts` |
| `readDown` | Reads down the whole page like a visitor, so every part that loads late does load | `tests/e2e/site.ts` |
| `backToTop` | Goes to the top of the page at once | `tests/e2e/site.ts` |
| `loseTheCode` | The code that holds these words never arrives, as with a bad connection. | `tests/e2e/site.ts` |
| `slowFrames` | Every frame says that it took 40 ms, as on a weak phone. | `tests/e2e/site.ts` |
| `demoOn` | A demo with its "Play it for me" bar | `tests/e2e/site.ts` |
| `finger` | A finger on the glass: it goes down, moves and lets go, as on a phone. | `tests/e2e/site.ts` |
| `worldIs` | Waits until the world is "drawn", or "afloat" with its ships as well, or "flat" when it gave up | `tests/e2e/world.ts` |
| `loseTheChip` | Takes the graphics chip away from the world, as a busy phone does | `tests/e2e/world.ts` |
| `harbourIs` | Waits until the harbour shows its ships on the "sea", or as a "list" | `tests/e2e/world.ts` |
| `chest` | The chest on the shore with the resume in it. | `tests/e2e/world.ts` |
| `BOXES` | The glass boxes. | `tests/e2e/world.ts` |
| `glassOf` | The glass of a box, without its words | `tests/e2e/world.ts` |
| `lightOn` | One kind of light on a box, such as "dawn", or "rim" for the beam on its edge | `tests/e2e/world.ts` |
| `partIsStill` | Waits until a part has faded in and has not moved for 300 ms | `tests/e2e/world.ts` |
| `stoppedClock` | A browser's frames for a quick test: time stands still until the test lets it pass. | `tests/logic/frames.ts` |
