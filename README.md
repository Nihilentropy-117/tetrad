# Tetrad

UNO-style color/number matching meets class-based dice combat. 2–8 players by
the rules, up to 4 over the network. **`DESIGN.md` is the rules canon** — it
contains every designer ruling; the original docx is ambiguous without it.

[Browser roadmap and milestone tests](ROADMAP.md)

## Browser table · Phase 1

The new Svelte/PixiJS workspace runs the opening locally in a module worker.
The existing Expo client and WebSocket server remain available for full matches.

![Four-seat opening in the browser](docs/opening.jpg)

Use Node 24 and npm from the repository root.

```sh
npm ci
npm run table
```

Open the Vite URL (normally http://localhost:5173). The preview uses four
free-for-all seats with seat 4 as dealer. Pick a class, switch seats with
the numbered buttons and repeat. After the fourth pick, **View classes**
shows all four choices. The preview stops there, before any dealer color
decision or combat.

The hand and field show the original illustrations and live rules text.
Before selection, cards with a single associated class preview its ability.
Once you choose, your hand shows your own class effects. The opening field
remains a reference. Swipe or use the arrow buttons on narrow screens.
Select a card to see the complete original print.
Those scans use older terminology, including Exceed for Inspiration.

- **New deal** accepts a seed or generates one. The initial seed is SABLE.
- The circular arrow clears all picks and repeats the current deal.
- The folder saves or restores a versioned JSON opening (seed, config and
  class choices). This local inspector lets one person view every seat.
  Anyone with the file can recreate the hands. Never send it as a peer view.
- The pulse icon reports the renderer, last worker processing time and
  sampled deck animation FPS. The renderer sleeps between changes and
  honors reduced motion. Canvas 2D covers devices without WebGL 2.

### Build and test

```sh
npm run build                        # static output in apps/table/dist
npx playwright install chromium      # once, or set CHROMIUM_PATH
npm run verify                       # type checks, unit tests, build, browser tests
docker compose -f compose.table.yml up --build  # standalone on http://localhost:4173
```

Serve the static output over HTTP so the browser can load module workers.
Set TABLE_PORT to override the Docker host port. The table requires no API
keys or running match server. The dev and build commands prepare 54 illustrations and their full WebP
references from the repository's move art, skipping duplicates. Rerun
`npm run assets -w @tetrad/table` after editing source art. The table seal and card backs are drawn locally. Cinzel and Inter ship with
their OFL licenses in the build's reference directory.

## Layout

```
packages/engine   pure, deterministic rules engine (no I/O, RNG lives in state)
packages/server   authoritative WebSocket server (rooms, redaction, timeouts, logs)
apps/table        local browser opening (Svelte, PixiJS, engine worker)
apps/client       React + Expo client, web-first (renders views, sends actions)
```

## Run the Expo client and match server

```sh
npm install

# 1. start the server (ws://0.0.0.0:8080; JSONL action logs in ./games)
npm start -w @tetrad/server

# 2. start the web client (open the printed URL, default http://localhost:8081)
npm run web -w @tetrad/client
```

In the client: enter the server address (`ws://<host>:8080`), a name, and
Create — share the 4-letter room code; friends Join over the LAN. The host
starts the game once 2–4 players are in.

## Development

```sh
npm test          # engine, server and table suites, incl. fuzz + replay determinism
npm run typecheck
```

Every game is fully reproducible from `(seed, config, action log)` — the
server writes exactly that as JSONL per room, and replaying it through the
engine is byte-identical (see `packages/engine/tests/fuzz.test.ts`).

Adding a class or card = adding a data file under
`packages/engine/src/classes/` (and, for new mechanics, a named handler in
`src/effects.ts`). The client needs no changes — legality, targets, and
prompts all arrive from the server.
