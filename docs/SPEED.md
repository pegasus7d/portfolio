# How fast is the site?

**In one sentence:** the new home page sends 4% more than the old one and draws three to four times as much in Projects and Skills;
if a visitor feels that, in seconds or in stutter, is still to be measured.

**Times and frames are still to be measured.** The owner decided on 1 Jan 2027 that this happens at the end, when the other
work is on main: Lighthouse, first words, frames a second, long tasks and the answer to a press. Where a chapter says "not there",
that is why. Until then nobody can say that the new version is faster or slower. What is here was only counted, not timed, so
other work on the computer did not disturb it.

Old is d7a7292, live before 1 Jan 2027. New is 8c5231e, live on that day. Both were built with `bun run build`, as on Vercel.
Measured on an Apple M4 with Chromium and no window. **Real phones and Safari are not measured.** The server on this
computer packs files with gzip, so the KB on the live site can be a little different.

To renew the numbers: `bun run bench`. Beside an older version, in turns: `bun run bench --old <folder of a built version>`.
Only what is counted, while others work: `bun run bench --beside`.

<!-- numbers: written by bun run bench -->

Measured on 2027-01-01 at commit 8c5231e, against d7a7292. 24 runs count, 0 were disturbed and thrown away, 0 did not finish, 0 saw an error on the page.

Each cell is the middle, then the lowest and the highest, then the number of runs.

### What a visitor notices

| What | Old | New | New against old |
| --- | --- | --- | --- |
| Memory of the page at the start | 8.5 MB (8.4 MB to 8.5 MB, 2 runs) | 8.6 MB (8.5 MB to 8.6 MB, 2 runs) | too few runs |
| Memory of the whole browser at the start | 373 MB (368 MB to 378 MB, 2 runs) | 429.5 MB (422 MB to 437 MB, 2 runs) | too few runs |
| Memory of the page after the whole page | 11.6 MB (11.5 MB to 11.7 MB, 2 runs) | 11.7 MB (always, 2 runs) | too few runs |
| Memory of the whole browser after the whole page | 409 MB (390 MB to 428 MB, 2 runs) | 497 MB (459 MB to 535 MB, 2 runs) | too few runs |
| Memory of the page after 1 walk | 12 MB (always, 2 runs) | 13.4 MB (13.3 MB to 13.4 MB, 2 runs) | too few runs |
| Memory of the whole browser after 1 walk | 456.5 MB (449 MB to 464 MB, 2 runs) | 528 MB (505 MB to 551 MB, 2 runs) | too few runs |
| Memory of the page after 10 walks | 14 MB (always, 2 runs) | 15.5 MB (15.4 MB to 15.6 MB, 2 runs) | too few runs |
| Memory of the whole browser after 10 walks | 506 MB (504 MB to 508 MB, 2 runs) | 583.5 MB (562 MB to 605 MB, 2 runs) | too few runs |
| Listeners after 1 walk | 627 (always, 2 runs) | 649.5 (626 to 673, 2 runs) | too few runs |
| Listeners after 10 walks | 672 (always, 2 runs) | 671 (always, 2 runs) | too few runs |
| React works again, for each step of a scroll | 1 (1 to 1, 2 runs) | 0.9 (0.9 to 0.9, 2 runs) | too few runs |
| In a hidden tab: draw calls a second | 0 (always, 2 runs) | 0 (always, 2 runs) | too few runs |

### Chapter by chapter, new

The last number in the brackets is the number of runs. At rest is 25 seconds after arriving; 0 means nothing is drawn.

| Chapter | Frames a second | 4 times slower | Picture when 4 times slower | Draw calls a frame | Triangles | Textures | Draw calls a second at rest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| intro | still to be measured | still to be measured | still to be measured | 33 (32 to 33, 2) | 596 k (594 k to 597 k, 2) | 7 (always, 2) | 1657 (1395 to 1919, 2) |
| about | still to be measured | still to be measured | still to be measured | 48 (always, 2) | 559 k (559 k to 559 k, 2) | 7 (always, 2) | 1939 (1572 to 2305, 2) |
| projects | still to be measured | still to be measured | still to be measured | 108 (107 to 108, 2) | 649 k (648 k to 651 k, 2) | 7 (always, 2) | 2715 (2204 to 3225, 2) |
| skills | still to be measured | still to be measured | still to be measured | 122 (always, 2) | 764 k (763 k to 764 k, 2) | 11 (always, 2) | 0 (always, 2) |
| graph | still to be measured | still to be measured | still to be measured | 45 (always, 2) | 628 k (628 k to 628 k, 2) | 11 (always, 2) | 0 (always, 2) |
| contact | still to be measured | still to be measured | still to be measured | 58 (always, 2) | 661 k (661 k to 661 k, 2) | 11 (always, 2) | 3454 (3451 to 3457, 2) |

### Chapter by chapter, old

| Chapter | Frames a second | 4 times slower | Picture when 4 times slower | Draw calls a frame | Triangles | Textures | Draw calls a second at rest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| intro | still to be measured | still to be measured | still to be measured | 32 (always, 2) | 577 k (577 k to 577 k, 2) | 7 (always, 2) | 1849 (1791 to 1907, 2) |
| about | still to be measured | still to be measured | still to be measured | 30 (29 to 30, 2) | 481 k (471 k to 490 k, 2) | 11.5 (9 to 14, 2) | 1847 (1791 to 1903, 2) |
| projects | still to be measured | still to be measured | still to be measured | 84 (74 to 93, 2) | 171 k (151 k to 191 k, 2) | 14 (always, 2) | 0 (always, 2) |
| skills | still to be measured | still to be measured | still to be measured | 95 (89 to 101, 2) | 196 k (183 k to 210 k, 2) | 24 (always, 2) | 7870 (6854 to 8886, 2) |
| graph | still to be measured | still to be measured | still to be measured | 34 (33 to 34, 2) | 552 k (545 k to 559 k, 2) | 24 (always, 2) | 0 (always, 2) |
| contact | still to be measured | still to be measured | still to be measured | 35 (always, 2) | 581 k (578 k to 584 k, 2) | 24 (always, 2) | 1860 (1622 to 2098, 2) |

### What each page sends

Before anybody scrolls, on a computer: the middle of 2 runs for each side.

| Page, KB | Words and styles | Code | Style files | Letters | Pictures | Fetched ahead | Together |
| --- | --- | --- | --- | --- | --- | --- | --- |
| / | 77 → 84 | 415 → 424 | 0 → 0 | 36 → 36 | 29 → 34 | 33 → 36 | 590 → 614 |
| /blog | 39 → 42 | 285 → 289 | 9 → 9 | 36 → 36 | 0 → 0 | 57 → 61 | 426 → 437 |
| /projects/ai-video-studio | 60 → 63 | 271 → 275 | 0 → 0 | 36 → 36 | 50 → 50 | 59 → 62 | 476 → 486 |
| /projects/ask-cimba-tests | 58 → 61 | 270 → 274 | 0 → 0 | 36 → 36 | 0 → 0 | 60 → 63 | 424 → 434 |
| /projects/cimba | 59 → 62 | 273 → 277 | 0 → 0 | 36 → 36 | 3 → 3 | 60 → 64 | 431 → 442 |
| /projects/command-center | 59 → 62 | 269 → 273 | 0 → 0 | 36 → 36 | 0 → 0 | 59 → 62 | 423 → 433 |
| /projects/distributed-encode | 58 → 61 | 269 → 273 | 0 → 0 | 36 → 36 | 0 → 0 | 60 → 63 | 423 → 433 |
| /projects/integrations | 59 → 62 | 270 → 275 | 0 → 0 | 36 → 36 | 39 → 39 | 60 → 63 | 464 → 475 |
| /projects/intentflow | 59 → 62 | 270 → 274 | 0 → 0 | 36 → 36 | 0 → 0 | 59 → 62 | 424 → 434 |
| /projects/usage-insights | 60 → 63 | 270 → 274 | 0 → 0 | 36 → 36 | 0 → 0 | 60 → 63 | 426 → 436 |
| /blog/ask-cimba-test-infra | 57 → 60 | 266 → 270 | 0 → 0 | 36 → 36 | 0 → 0 | 45 → 49 | 404 → 415 |
| /blog/building-intentflow | 57 → 60 | 266 → 270 | 0 → 0 | 36 → 36 | 0 → 0 | 45 → 48 | 404 → 414 |

<!-- end of the numbers -->

## What is weakest

Found by counting. What limits the speed can only be named when time is measured, so this list is a first order, not a verdict.

1. **React works on almost every step of a scroll.** On about 85 of 100 steps the whole menu with its links is made again, and the guide
   on about 80. The menu needs it for one number, its progress line. The old version did it on every step.
2. **The career map and Projects never come to rest.** The world stops drawing after about 10 quiet seconds, but the map sails
   on about every 9 seconds and Projects turns every 8. So it draws 60 times a second for as long as somebody reads there. That costs battery and warmth.
   In the old version Projects drew nothing at rest. The opening and the sunrise move all the time on purpose.
3. **Every chapter sends 560,000 to 760,000 triangles a frame.** In Projects that was 171,000 before, in Skills 196,000. In the
   opening and in Skills about 555,000 of them are the island: grass 227,000, the ground 216,000 and the rocks 111,000. Ground and rocks are
   drawn twice, the second time for their shadow, on every frame, also when the island is far away.
4. **Every page carries framer-motion.** The files with it are 55 KB of about 270 KB of code, and only the menu and the project card use it.
5. **Skills needs 122 draw calls a frame**, the most of all chapters.

Good already: a hidden tab draws nothing. Skills and Architecture come to rest within 25 seconds; in the old version Skills never did. Pictures on
the graphics chip take 35 MB instead of 103 MB. No page reported an error. How often the others draw at rest depends on how busy the computer
was; that they draw at all does not. Memory grows by about 2 MB in nine walks through the site, in both versions: small, but it should be zero.

## The five changes that promise most

| Change | Why |
| --- | --- |
| Write the progress line and the guide's number for the styles, without React | It happens on every scroll step, also on the slowest phone |
| Let the world rest between two moves of the map and of Projects | People read longest there. The water would stand still sooner, so the owner has to agree |
| Draw the shadow of the island only when its light moves, and less grass when it is far away | The island is most of what is drawn in the opening and in Skills. Done well, nobody sees a difference; screenshots have to prove it |
| Move the menu and the card from framer-motion to CSS | Up to 55 KB less on every page, and it comes before the page can be used |
| Join the parts of the ships that never move by themselves | Fewer draw calls in the heaviest chapter |

## Goals for the second step

Proposed by t9. The ones about time get their final number after the first quiet measurement.

- Lighthouse 100 on phone and computer. First words under 1 s on 4G and under 2 s on slow 3G.
- 60 frames a second in every chapter on this Mac, at least 50 with the processor 4 times slower, no frame over 50 ms, no long task while scrolling.
- A press is answered within 100 ms with the processor 4 times slower.
- Nothing is drawn in a hidden tab (reached), or at rest. Not honest for the opening and the sunrise, which move on purpose, or while the map and Projects play.
  There the goal is: nothing is drawn between two moves.
- Memory is the same after one walk and after ten. Today it grows by about 2 MB.
- The home page sends no more than today: 614 KB.
