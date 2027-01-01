# The world: art bible

One night around one lighthouse. Every picture on the site is a camera standing somewhere in it. Measure every new
picture against this page. If a picture breaks a line here, the picture is wrong, or this page has to change first.

The way of working comes from [Athenaion](https://github.com/Leonxlnx/athenaion) (MIT): an art bible, a target for each
place, and a loop of render, compare, repair. The code is our own.

## One night, one light

- **The lighthouse is the reason for everything.** Its lamp is the brightest thing in any picture outside. From every place you can
  find it, or at least its light. It always stands for the way home.
- **Two kinds of light, never a third.** Cold light comes from the sky and the moon and is wide and weak. Warm light comes from
  lamps, and is small, near and strong. Warm light means somebody is there, so it stands where the reader should look.
- Each picture has one main lamp close to the eye. Everything else is quieter than that one.
- Shadows are blue, never black and never brown. Mist may glow around a lamp, but it does not turn the night brown.

| Hour | Where | Sky low over the water | Sky high up | Mist | Who uses it |
|---|---|---|---|---|---|
| Harbour | north of the island, moon behind the viewer | `#1b3350` | `#060d1a` | thin, in banks on the water | project pages |
| Deep night | inside the lighthouse | `#0e1c30` in the window | `#04080f` | none inside | blog |
| Before dawn | out at sea | `#1c3a55` | `#16202c` | thick, everything is gone after about 90 m | page not found |

Warm lamps are `#ffd79a` on the screen (`--gold`), and go to white only in the flame itself.

## The map

Metres, as in `components/lighthouse/world/places.ts`. The lighthouse is the middle. South is towards the viewer of the home page.

| Place | Where | Sizes that hold everywhere |
|---|---|---|
| Lighthouse | 0, 0 | grass at 13 m, lamp at 35 m, tower 6.5 m wide at its foot |
| Keeper's room | in the tower, halfway up | round, 4 m wide, one window to the harbour |
| Harbour | 150 m north | eight ships, each 12 m long and 4 m wide |
| Fog bank | 205 m south-west | the island is gone, the lamp is a soft ball of light, its two beams can still be followed |

Near the eye everything has human size: the eye is 1.6 m above the deck, a deck board 13.5 cm wide, a crate 66 cm, rope 3 cm thick, a
storm lantern 45 cm high. The ships of the home page carry crates of 1.5 m so their pictures can be read from far away. Up close they are real crates.

## The eight ships

A ship keeps the paint it has on the home page, its crates are what the project is made with, and one thing on deck says what the
project does. Nothing on board may claim a thing the project page does not say. `tests/logic/render.test.ts` holds the numbers.

| Project | Hull | What only this ship carries | The words on its page |
|---|---|---|---|
| Usage Insights | navy | ten brass gauges on one board | "10 enterprise customers can see what their AI costs" |
| AI Workspace | green | a speaking tube, and an open book with a stamp | "Ask in plain English, then approve what happens next" |
| Integrations | dark red | 28 small lamps, all joined to one mast | "28 apps, and one place to ask" |
| IntentFlow | slate | the handle that gives orders to the engine, still upright, and a plan of four steps | "Nothing runs until you have read the plan and said yes" |
| Ask Cimba Tests | teal | a level balance, weights on one pan and a bag on the other | "Two right answers can look completely different" |
| Distributed Encode | brown | boxes of one size in a line, and five lanterns, three of them lit | "Scales workers from 1 to 5" |
| AI Video Studio | violet blue | a film projector, and seven cans | "The seven stages" |
| Command Center | olive | a telescope, and a signal lamp with its shutter closed | "Everything is in view, and nothing is sent without a click" |

All eight are seen from the same place on deck, so they belong together. The beam of the lighthouse has turned a little further on each:
it is one night, and time goes on. A small lamp under the roof of the wheelhouse stands opposite the eye, so the wet deck between them shines.

## The keeper's room

Halfway up the tower, round, lined with dark oak. One deep window looks over the harbour. It is ten past two at night, it rains, the keeper has just left.

- **The blog** is the whole room: the window with the lights of the ships, the desk, one oil lamp, the logbook open. The title lies on the dark wall on the
  left, and the posts begin where the desk ends. Only the flame of the lamp moves.
- **A post** is an entry on an empty page of that book: date, title and what it is about, in dark ink on paper in lamplight. Its lower end sinks into the night, and
  everything that is read for long stands below it on the quiet night, as on every page. Nothing moves there at all.
- The paper behind the words is the lightest thing on the page and lies flat from just beside the fold. Towards the fold a page turns away from the lamp and gets grey: there no word
  may stand. The eye forgives it, the measure does not (it was 2 to 1 once, and looked fine).
- The handwriting on the other page cannot be read, on purpose: nothing in a picture may say something that is not on the site.
- Cold light comes only through the window, warm light only from the lamp. Indoors wood is dry and rubbed smooth, and glass has no drops, except the window.

## Lost in the fog

The page not found. Before dawn, out at sea, nothing but water and fog. The small red boat that travels through the home page drifts there: its lamp is on, the wheel
and a kettle stand behind the lit window, and nobody is on board. Ahead the light of the lighthouse comes through the fog. It is the way home, and the button says the same.

- The words lie on the empty side, lower than the beam. The beam never runs through a letter.
- Only one thing moves: the light ahead slowly swells and fades, as a turning lamp does in fog.
- The fog is blue. Only the glow around a lamp is warm.

## Materials

Everything here has been at sea. Nothing is new, nothing is a ruin: somebody takes care of it.

| Material | Colour in daylight | Shine | What you see close up |
|---|---|---|---|
| Deck boards | `#84694f` | dull, pools like a mirror | grain, black seams, two nails at each end, wet places |
| Tarred wood, oak | `#7b5b3e` | dull | darker grain, worn round at the edges |
| Crates, pine | `#ac8e67` | dull | boards, nails, a mark pressed on with ink that has worn |
| Paint | the ship's own | half shiny | brush lines, chips down to the wood, dirt running down |
| Iron | `#5a5c5f` | half shiny | pits, rust where water stays |
| Brass | `#ebc586` | shiny, dull where hands do not reach | fine scratches |
| Rope, hemp | `#a38c6e` | none | three strands laid around each other |
| Wool, oilskin | quiet, or oilskin yellow | none | the weave |
| Old paper | `#e6dcc4` | none | edges darker than the middle |
| Glass | none | mirror | raindrops, a little green, never perfectly clean |
| Wet rock | `#4b4742` | shiny below 2 m | cracks and layers |

## Detail, and quiet

- Detail is where the eye rests: within 5 m of the camera, beside the main lamp. Farther away the mist takes it, and that is right.
- **Words lie on quiet parts.** Behind a title there is only sky, water or mist, and at least 7 to 1 contrast for small words.
- Behind text that is read for long, nothing moves and nothing is lighter than `--panel`.
- A picture has one way in: lamp first, then the lighthouse, then the small things.

## What never appears

- People, faces, hands. The lamps are lit, somebody has just left.
- Words that are not on the page already, except what is stencilled on a crate. Names of companies only as the site already shows them.
- Daylight, blue hour postcards, lens flare with coloured dots, glowing neon, a third colour of light.
- Pirates, skulls, treasure other than the one chest, guns, wrecks.
- Anything copied: no photos, no bought models, no pictures made by another model.

## How a picture is made

`scripts/render.mjs` follows light through the real 3D objects of the site and runs on this Mac only. Visitors get one still picture.

1. Say what the picture should be, here, before building. Sketch it with a quick render of 20 rounds.
2. Render. Look at it beside the target and beside the live world from the same place.
3. Name the three biggest differences. Repair those, and nothing else. Again.
4. Done when the next three differences are smaller than what the picture already gives.
