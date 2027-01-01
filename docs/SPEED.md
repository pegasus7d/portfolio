# How fast is the site?

**In one sentence:** the final version is lighter and smoother than the old one on a slow computer, but its first words come a little later
(0.02 s on 4G, 0.08 s on slow 3G) and the browser holds about 60 MB more after ten walks through the site.

The tables below are step 1: the version before the speed work. What the speed work changed since then stands under "What was tried".

Old is d7a7292, live before 1 Jan 2027. New is 5b78d28, the version with all repairs and without framer-motion. Both were built with
`bun run build`, as on Vercel. Measured on an Apple M4 with Chromium and no window, old and new in turns, only while the computer was quiet.
**Real phones and Safari are not measured.** The server on this computer packs files with gzip, so the KB on the live site can be a little different.

To renew the numbers: `bun run bench`. Beside an older version, in turns: `bun run bench --old <folder of a built version>`.
Only what is counted, while others work: `bun run bench --beside`.

<!-- numbers: written by bun run bench -->

Measured on 2027-01-01 at commit 5b78d28, against d7a7292. 134 runs count, 2 were disturbed and thrown away, 0 did not finish, 0 saw an error on the page.

Each cell is the middle, then the lowest and the highest, then the number of runs.

### What a visitor notices

| What | Old | New | New against old |
| --- | --- | --- | --- |
| Phone, 4G: Lighthouse, of 100 | 88 (always, 5 runs) | 90 (90 to 92, 5 runs) | better |
| Phone, 4G: first words | 1.10 s (1.09 s to 1.11 s, 5 runs) | 1.13 s (1.10 s to 1.55 s, 5 runs) | no clear difference |
| Phone, 4G: biggest thing | 3.84 s (3.51 s to 3.84 s, 5 runs) | 3.45 s (3.27 s to 3.57 s, 5 runs) | no clear difference |
| Phone, 4G: blocked while loading | 86 ms (67 ms to 184 ms, 5 runs) | 82 ms (71 ms to 163 ms, 5 runs) | no clear difference |
| Phone, 4G: things that jump | 0.000 (always, 5 runs) | 0.000 (always, 5 runs) | the same |
| Phone, 4G: sent | 586 KB (always, 5 runs) | 565 KB (always, 5 runs) | better |
| Scrolling: frames a second in the slowest chapter | 59.4 (56.4 to 59.9, 5 runs) | 60 (59.7 to 60, 5 runs) | no clear difference |
| Scrolling: worst frame | 33 ms (33 ms to 117 ms, 5 runs) | 33 ms (33 ms to 50 ms, 5 runs) | no clear difference |
| Scrolling: long tasks | 0 (0 to 2, 5 runs) | 0 (0 to 1, 5 runs) | no clear difference |
| Scrolling, processor 4 times slower: frames a second in the slowest chapter | 54.7 (52.3 to 54.8, 5 runs) | 56.9 (56.5 to 57.2, 5 runs) | better |
| Scrolling, processor 4 times slower: worst frame | 117 ms (83 ms to 117 ms, 5 runs) | 133 ms (117 ms to 133 ms, 5 runs) | no clear difference |
| Scrolling, processor 4 times slower: long tasks | 3 (2 to 3, 5 runs) | 1 (always, 5 runs) | better |
| The trip: frames a second in the slowest chapter | 59.9 (always, 1 runs) | 59.7 (always, 1 runs) | too few runs |
| The trip: worst frame | 33 ms (always, 1 runs) | 50 ms (always, 1 runs) | too few runs |
| The trip: long tasks | 0 (always, 1 runs) | 0 (always, 1 runs) | too few runs |
| The trip, processor 4 times slower: frames a second in the slowest chapter | 59.2 (always, 1 runs) | 58 (always, 1 runs) | too few runs |
| The trip, processor 4 times slower: worst frame | 83 ms (always, 1 runs) | 150 ms (always, 1 runs) | too few runs |
| The trip, processor 4 times slower: long tasks | 3 (always, 1 runs) | 2 (always, 1 runs) | too few runs |
| Answer to a press, phone, processor 4 times slower: the menu | 80 ms (always, 5 runs) | 88 ms (80 ms to 104 ms, 5 runs) | no clear difference |
| Answer to a press, phone, processor 4 times slower: a project button | 80 ms (72 ms to 80 ms, 5 runs) | 80 ms (always, 5 runs) | no clear difference |
| Answer to a press, phone, processor 4 times slower: a role | 80 ms (72 ms to 88 ms, 5 runs) | 88 ms (88 ms to 96 ms, 5 runs) | no clear difference |
| Answer to a press, phone, processor 4 times slower: What if | 80 ms (72 ms to 80 ms, 5 runs) | 72 ms (72 ms to 80 ms, 5 runs) | no clear difference |
| Answer to a press, phone, processor 4 times slower: the chest | not there | 80 ms (72 ms to 104 ms, 5 runs) | - |
| Home page, phone, really held back to 4G: first words | 460 ms (452 ms to 468 ms, 5 runs) | 480 ms (476 ms to 492 ms, 5 runs) | worse |
| Home page, phone, really held back to slow 3G: first words | 972 ms (968 ms to 972 ms, 5 runs) | 1.05 s (1.04 s to 1.05 s, 5 runs) | worse |
| A project, phone, really held back to 4G: first words | 480 ms (472 ms to 516 ms, 5 runs) | 484 ms (476 ms to 484 ms, 5 runs) | no clear difference |
| A project, phone, really held back to slow 3G: first words | 1.02 s (1.02 s to 1.02 s, 5 runs) | 1.05 s (1.04 s to 1.05 s, 5 runs) | worse |
| A post, phone, really held back to 4G: first words | 460 ms (448 ms to 464 ms, 5 runs) | 464 ms (456 ms to 484 ms, 5 runs) | no clear difference |
| A post, phone, really held back to slow 3G: first words | 996 ms (984 ms to 1.01 s, 5 runs) | 1.02 s (1.02 s to 1.03 s, 5 runs) | worse |
| Memory of the page at the start | 8.4 MB (always, 5 runs) | 8.1 MB (8.1 MB to 8.2 MB, 5 runs) | better |
| Memory of the whole browser at the start | 409 MB (406 MB to 436 MB, 5 runs) | 437 MB (423 MB to 443 MB, 5 runs) | no clear difference |
| Memory of the page after the whole page | 11.6 MB (always, 5 runs) | 11 MB (always, 5 runs) | better |
| Memory of the whole browser after the whole page | 471 MB (452 MB to 531 MB, 5 runs) | 481 MB (478 MB to 534 MB, 5 runs) | no clear difference |
| Memory of the page after 1 walk | 12 MB (always, 5 runs) | 12.6 MB (always, 5 runs) | worse |
| Memory of the whole browser after 1 walk | 505 MB (488 MB to 510 MB, 5 runs) | 512 MB (497 MB to 549 MB, 5 runs) | no clear difference |
| Memory of the page after 10 walks | 13.9 MB (13.7 MB to 13.9 MB, 5 runs) | 14.5 MB (14.5 MB to 14.6 MB, 5 runs) | worse |
| Memory of the whole browser after 10 walks | 541 MB (514 MB to 564 MB, 5 runs) | 599 MB (582 MB to 627 MB, 5 runs) | worse |
| Listeners after 1 walk | 627 (always, 5 runs) | 621 (586 to 621, 5 runs) | better |
| Listeners after 10 walks | 672 (always, 5 runs) | 666 (always, 5 runs) | better |
| React works again, for each step of a scroll | 1 (1 to 1, 2 runs) | 0.9 (0.9 to 0.9, 2 runs) | too few runs |
| In a hidden tab: draw calls a second | 0 (always, 2 runs) | 0 (always, 2 runs) | too few runs |

### Chapter by chapter, new

The last number in the brackets is the number of runs. At rest is 25 seconds after arriving; 0 means nothing is drawn.

| Chapter | Frames a second | 4 times slower | Picture when 4 times slower | Draw calls a frame | Triangles | Textures | Draw calls a second at rest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| intro | 60 (59.7 to 60, 5), worst 33 ms (33 ms to 50 ms, 5) | 56.9 (56.5 to 57.2, 5), worst 133 ms (117 ms to 133 ms, 5) | 3D, 1.50 (always, 5) | 33 (always, 2) | 594 k (594 k to 594 k, 2) | 7 (always, 2) | 1652 (1649 to 1654, 2) |
| about | 60.3 (60.2 to 60.4, 5), worst 17 ms (always, 5) | 60.4 (59.3 to 60.4, 5), worst 17 ms (17 ms to 67 ms, 5) | 3D, 1.50 (always, 5) | 48 (always, 2) | 558 k (558 k to 558 k, 2) | 7 (always, 2) | 1991 (1984 to 1998, 2) |
| projects | 60.3 (60.2 to 60.4, 5), worst 17 ms (always, 5) | 60.3 (60.2 to 60.3, 5), worst 17 ms (always, 5) | 3D, 1.50 (always, 5) | 108 (always, 2) | 649 k (649 k to 649 k, 2) | 7 (always, 2) | 2803 (2793 to 2812, 2) |
| skills | 60.3 (60.1 to 60.3, 5), worst 17 ms (always, 5) | 59.9 (59.2 to 60.1, 5), worst 33 ms (33 ms to 33 ms, 5) | 3D, 1.50 (always, 5) | 122 (always, 2) | 765 k (764 k to 765 k, 2) | 11 (always, 2) | 0 (always, 2) |
| graph | 60.3 (60.1 to 60.4, 5), worst 17 ms (17 ms to 33 ms, 5) | 60.3 (60.3 to 60.4, 5), worst 17 ms (always, 5) | 3D, 1.50 (always, 5) | 45 (always, 2) | 627 k (627 k to 627 k, 2) | 11 (always, 2) | 0 (always, 2) |
| contact | 60.2 (60 to 60.4, 5), worst 17 ms (17 ms to 33 ms, 5) | 60.2 (59.8 to 60.4, 5), worst 17 ms (17 ms to 33 ms, 5) | 3D, 1.50 (always, 5) | 58 (always, 2) | 661 k (661 k to 661 k, 2) | 11 (always, 2) | 3458 (3453 to 3463, 2) |

### Chapter by chapter, old

| Chapter | Frames a second | 4 times slower | Picture when 4 times slower | Draw calls a frame | Triangles | Textures | Draw calls a second at rest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| intro | 60.2 (60.1 to 60.2, 5), worst 17 ms (always, 5) | 60.2 (60.1 to 60.2, 5), worst 17 ms (always, 5) | 3D, 1.50 (always, 5) | 32 (always, 2) | 577 k (577 k to 577 k, 2) | 7 (always, 2) | 1849 (1791 to 1907, 2) |
| about | 59.9 (57.9 to 60.3, 5), worst 33 ms (17 ms to 117 ms, 5) | 54.7 (52.3 to 54.8, 5), worst 117 ms (83 ms to 117 ms, 5) | 3D, 1.50 (always, 5) | 30 (29 to 30, 2) | 481 k (471 k to 490 k, 2) | 11.5 (9 to 14, 2) | 1847 (1791 to 1903, 2) |
| projects | 60.3 (60.2 to 60.3, 5), worst 17 ms (always, 5) | 60.3 (60.2 to 60.3, 5), worst 17 ms (always, 5) | 3D, 1.75 (always, 5) | 84 (74 to 93, 2) | 171 k (151 k to 191 k, 2) | 14 (always, 2) | 0 (always, 2) |
| skills | 59.6 (57.9 to 60, 5), worst 33 ms (33 ms to 117 ms, 5) | 58.8 (57.5 to 59.1, 5), worst 50 ms (33 ms to 100 ms, 5) | 3D, 1.75 (always, 5) | 95 (89 to 101, 2) | 196 k (183 k to 210 k, 2) | 24 (always, 2) | 7870 (6854 to 8886, 2) |
| graph | 60.2 (56.4 to 60.3, 5), worst 17 ms (17 ms to 100 ms, 5) | 60.2 (59.5 to 60.3, 5), worst 17 ms (17 ms to 33 ms, 5) | 3D, 1.50 (always, 5) | 34 (33 to 34, 2) | 552 k (545 k to 559 k, 2) | 24 (always, 2) | 0 (always, 2) |
| contact | 60.3 (60.2 to 60.4, 5), worst 17 ms (always, 5) | 60.3 (59.5 to 60.4, 5), worst 17 ms (17 ms to 50 ms, 5) | 3D, 1.50 (always, 5) | 35 (always, 2) | 581 k (578 k to 584 k, 2) | 24 (always, 2) | 1860 (1622 to 2098, 2) |

### What each page sends

Before anybody scrolls, on a computer: the middle of 2 runs for each side.

| Page, KB | Words and styles | Code | Style files | Letters | Pictures | Fetched ahead | Together |
| --- | --- | --- | --- | --- | --- | --- | --- |
| / | 77 → 83 | 415 → 381 | 0 → 0 | 36 → 36 | 29 → 34 | 33 → 36 | 590 → 570 |
| /blog | 39 → 42 | 285 → 246 | 9 → 9 | 36 → 36 | 0 → 0 | 57 → 59 | 426 → 392 |
| /projects/ai-video-studio | 60 → 63 | 271 → 232 | 0 → 0 | 36 → 36 | 50 → 50 | 59 → 62 | 476 → 443 |
| /projects/ask-cimba-tests | 58 → 61 | 270 → 231 | 0 → 0 | 36 → 36 | 0 → 0 | 60 → 62 | 424 → 390 |
| /projects/cimba | 59 → 62 | 273 → 235 | 0 → 0 | 36 → 36 | 3 → 3 | 60 → 63 | 431 → 399 |
| /projects/command-center | 59 → 62 | 269 → 230 | 0 → 1 | 36 → 36 | 0 → 0 | 59 → 62 | 423 → 391 |
| /projects/distributed-encode | 58 → 61 | 269 → 230 | 0 → 0 | 36 → 36 | 0 → 0 | 60 → 62 | 423 → 389 |
| /projects/integrations | 59 → 61 | 270 → 232 | 0 → 0 | 36 → 36 | 39 → 39 | 60 → 62 | 464 → 430 |
| /projects/intentflow | 59 → 62 | 270 → 231 | 0 → 0 | 36 → 36 | 0 → 0 | 59 → 62 | 424 → 391 |
| /projects/usage-insights | 60 → 62 | 270 → 231 | 0 → 0 | 36 → 36 | 0 → 0 | 60 → 62 | 426 → 391 |
| /blog/ask-cimba-test-infra | 57 → 58 | 266 → 228 | 0 → 0 | 36 → 36 | 0 → 0 | 45 → 47 | 404 → 369 |
| /blog/building-intentflow | 57 → 58 | 266 → 228 | 0 → 0 | 36 → 36 | 0 → 0 | 45 → 47 | 404 → 369 |

<!-- end of the numbers -->

## How to read it

- **Better and worse** are only said when all runs of one side are on the same side of all runs of the other, with 5 runs each. Rows with 1 or 2
  runs show the size of a thing, not a winner.
- **Lighthouse counts the biggest thing much later than a visitor sees it.** It loads the page at full speed and then works out what a slow network
  would do. On this computer the scripts arrive before the first picture, so it adds them to the wait: 3.5 s. In the same run the browser
  showed the first words and the biggest thing together after 0.15 s, and with the network really held back to 4G after 0.48 s. That estimate is
  what keeps the number at 90. An earlier measurement with 3 runs gave 100; its reports are gone, so the difference cannot be explained.
- **On slow 3G** the site shows the flat picture instead of the 3D world, on purpose.

## What was weakest, and what is left

1. **The opening stopped once, on a slow computer**, for 133 ms. Repaired, see attempt 1.
2. **React worked on almost every step of a scroll.** Repaired, see attempt 2.
3. **The first words wait for the styles.** Of the 21 KB in front of them, 20 are styles, and on slow 3G each KB costs about 20 ms. Attempt 5 took
   away what was not used. The styles of the chapters further down could be sent after the first words. That would save about 9 KB, by estimate
   0.18 s on slow 3G, but it needs a mechanism of our own beside Next.js. Not built, because the goal is met.
4. **The career map and Projects never come to rest.** The map sails on about every 9 seconds and Projects turns every 8, so the world draws
   60 times a second for as long as somebody reads there. That costs battery and warmth. To let it rest in between changes the water, so the owner decides.
5. **The browser holds about 60 MB more after ten walks** than with the old version. It is not a leak without an end: over 17 walks the graphics
   part did not grow, and the page's part went from 217 to 261 MB in nine walks and then only to 274. What holds it is not found. 5 listeners are added
   on each walk, in the old version too.

Good already: 60 frames in every chapter, a hidden tab draws nothing, nothing jumps while loading, and a press is answered in about 80 ms with the processor 4 times
slower. Skills and Architecture come to rest; in the old version Skills never did. Pictures on the graphics chip take 35 MB instead of 103 MB.

## What was tried

Each attempt was measured against the version before it, 5 quiet runs a side, in turns. One that does not help by more than the noise is taken back completely.
Every attempt was compared with 37 pictures taken with the clock stopped. Two runs of the same version already differ, by up to 2 of 255 steps in up to 173 points, so zero
cannot be asked for. The attempts that were kept stay at 2 steps and 212 points.

**Can the measuring tell slow from fast?** Yes. Scrolling with the processor 4 times slower: the same version against itself shows no clear difference. With
2 ms of extra work on each scroll step the page is busy 58.5% of the time instead of 46%. With 20 ms it falls from 57 to 31 frames. After this proof the
measuring was not changed any more.

| Attempt | Before | After | Kept? |
| --- | --- | --- | --- |
| 1. Make the night in small pieces. Worst frame while scrolling, 4 times slower | 133 ms (117 to 133) | 50 ms (34 to 67) | Yes |
| 2. The menu line and the boat of the guide without React. How busy the page is, 4 times slower | 46.5% (46 to 50) | 38% (37 to 38.5) | Yes |
| 3. Give the graphics chip back when the home page is left. The whole browser after ten walks | 579 MB (559 to 608) | 622 MB (578 to 636) | No: no clear difference |
| 4. Draw the sky last, only where nothing covers it. One frame of the opening | 9.5 ms (9.4 to 9.5) | 9.5 ms (9.3 to 9.6) | No: no clear difference, and single points changed |
| 5. Send each page only the styles it uses. First words on slow 3G | 1060 ms (1052 to 1068) | 1036 ms (1036 to 1040) | Yes. On 4G no clear difference |
| 6. No GSAP in the first load: 43 KB less code on every page. When the home page answers a press on slow 3G | 7.56 s (7.56 to 7.57) | 7.02 s (7.02 to 7.03) | Yes |
| The same on 4G | 1.83 s (1.82 to 1.85) | 1.79 s (1.77 to 1.80) | Yes. On a project page no clear difference |

**Attempt 6, and the feel of the opening.** GSAP did two small things in the first load: it softened the scroll of the opening and brought the chapters in.
`lib/soften.ts` does that now, on the same curves. With the clock stopped, 144 frames of the opening are equal to the third decimal on a computer and on a phone, and 60
frames of an entrance differ by 0.001 at most. In two pictures of the climb on a phone, single points of the grass differ by up to 65 steps (253 points of 329,000
by more than 3), without anything having moved. The film page still loads GSAP, when it is needed. "Answers" means that React has taken over the menu
button; it was measured beside `bun run bench`, with the same brakes.

**Not built, because it cannot bring much:** keeping the shadow of the standing island. Without drawing any shadow again, a frame of the opening takes
8.4 ms instead of 9.5, one of the map 7.3 instead of 7.6, and Skills and the sunrise stay the same (3 runs each). The boat rocks in the opening, so the real saving would be
smaller still. Without Tailwind, since 1 Jan 2027, each page is 7 to 8 KB smaller (compressed, counted on the built pages).

**What this Mac cannot show:** its graphics chip is fast and skips hidden surfaces by itself. Work that only helps a weak graphics chip stays inside the noise here.

## Goals

| Goal | Now |
| --- | --- |
| Lighthouse on a phone not below today's range, 90 to 92 | 90. 100 is not an honest goal, see above. The computer is not measured |
| First words under 1 s on 4G and under 2 s on slow 3G, with the network really held back | Reached: 0.48 s and 1.04 s |
| 60 frames in every chapter, at least 50 with the processor 4 times slower | Reached: 60, and about 59 in the slowest chapter |
| No frame over 50 ms and no long task while scrolling, also 4 times slower | Nearly: the middle run has none, single runs reached 67 ms |
| A press answered within 100 ms, 4 times slower | Reached in the middle, but the menu and the chest once took 104 ms |
| Nothing drawn in a hidden tab, or between two moves | Hidden: reached. Between two moves: the owner decides |
| The same memory after one walk and after ten | Not reached, see above |
| The home page not heavier than 614 KB | Reached: 523 KB |
