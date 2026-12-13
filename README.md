# Brinewick Ledger — One Day at the Ninth Bell

![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Minghixn/fishing-game/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Minghixn/fishing-game/reward.svg)

An original fishing game built for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

You are the angler in the yellow oilskin coat on Brinewick pier. The harbour
bell tolls at six in the morning and the ledger opens: one day, three fishing
spots, four baits, fourteen species, three orders pinned to the chandler's
board, and weather that rolls in off the water. At eight in the evening the
ledger closes and the day is written up with stars.

## How to play

- **Walk the pier** — `A`/`D` or arrow keys (or click a signpost).
  Shingle Steps is gentle, the Kelp Garden is plump, the Ninth Bell Buoy is
  deep and heavy.
- **Choose bait** — `Q`/`E` cycles the tin. Bread crumb for surface fish,
  mud worm all-round, brine shrimp for kelp and deep fish, glow lures for
  the rare dawn-and-dusk hunters. Press `C` for the chandler's shop.
- **Cast** — hold `Space` (or the mouse) and release in the green sweet
  zone. Far casts reach deeper, rarer water; overcast and you spook them.
- **The bite** — nibbles dip the bobber and lie. Strike only on the plip
  and the red `!`.
- **The fight** — hold `Space` to reel. When the fish gathers itself and
  surges, release, or the line tension snaps your line. Reading the fish
  beats mashing the button.
- **The ledger** — keep fish for coins or release them for kindness, which
  makes rare fish bolder. `J` opens the species journal; completing the
  chandler's orders pays bonuses. `P` pauses, `M` mutes, `H` shows help.

Dawn and dusk stir the big ones, soft rain wakes the harbour, and a gust
front bullies your line. Species, spots, baits, phases and weather all bend
the odds of what takes your hook — including, at dusk under the buoy, the
Ninth Bellfish, which rings faintly when it turns.

## How to run

The game is plain static files with no build step and no network requests:
serve the `game/` folder with any static HTTP server (or open
`game/index.html` in a desktop browser) and play.

To produce the make.fun hand-in (copies `game/` and `screenshots/` out and
writes `dossier.json` with the vendored library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Node 22.18 or later. All art is drawn in code on a canvas; every sound is
synthesised with WebAudio — there are no image or audio files.

## Layout

- `game/index.html` — the page
- `game/src/data.js` — species, baits, rods, lines, spots, weather, orders
- `game/src/game.js` — the rules: cast, bite, fight, shop, journal, day cycle
- `game/src/scene.js` — the harbour painting: sky, sea, pier, angler, bell buoy
- `game/src/fishart.js` — every species drawn from code
- `game/src/ui.js` — HUD, gauges, catch card, journal, shop, day-end ledger
- `game/src/audio.js` — synthesised splashes, plips, reel clicks and the bell
- `game/src/main.js` — boot, input and the render loop
- `main.ts` — the hand-in program; `vendor/makefun-game.ts` — the kit library
- `screenshots/` — renders of the game; the first by name is the cover

MIT licensed; see `LICENSE`.
