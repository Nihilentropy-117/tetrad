# Tetrad

Tetrad combines color and number matching with eight character classes, dice combat and two ways to win. Empty your hand and survive the final interrupt, or eliminate every enemy. A Blue 1 can be a standard attack or a Warlock's Life Drain. The physical card stays the same. The player changes what it does.

**The illustrated table plays complete local games.** Share one browser between two to four players. Four players can also play in opposite-seat teams. The Expo client and WebSocket server remain available for separate devices.

![Local match with the illustrated hand, public field and combat history](docs/local-table.jpg)

| I want to… | Start here |
| --- | --- |
| Run the new table | [Local preview](#local-preview) |
| Play a match with friends now | [Full matches](#full-matches) |
| Resume development after a break | [TODO.md](TODO.md) — current checkpoint, first change, test cases and remaining work |
| Understand the milestones | [ROADMAP.md](ROADMAP.md) — seven phases and exit tests |
| Design a screen or change artwork | [STYLE.md](STYLE.md) — visual, interaction, accessibility and implementation guidance |
| Settle a game rule | [DESIGN.md](DESIGN.md) — rules digest, designer answers and provisional engine interpretations |

The original Word document and printed cards preserve design history. Some names, numbers and interactions have changed. Use the rules and rulings in DESIGN for gameplay. Its original architecture and build plan describe the earlier project. Use ROADMAP and TODO for current delivery order.

## Choose the right client

| Capability | Illustrated table | Expo web client |
| --- | --- | --- |
| Workspace | `apps/table` | `apps/client` |
| Run | `npm run table` | `npm run web -w @tetrad/client` plus the server |
| Rules authority | Local module worker | Node WebSocket room |
| Human seats | 2–4 pass-and-play seats, four for teams | 2–4 active players, exactly four for teams |
| Current endpoint | Victory, placements and rematch | Turns, decisions, combat and results |
| Persistence | Three autosaves, v2 match files and v1 inspector | Browser rejoin token and server-side action logs |
| Network | No match server needed | Authoritative WebSocket server required |

The shared engine accepts 2–8 players. The planned browser product supports **one to four humans**, including one human playing local computer opponents. No one-seat engine mode is needed. Offline bots, WebRTC, optional signaling and installed offline play are planned work.

## Local preview

Use Node 24 with npm. On Arch Linux, check `node --version` before installing. Run commands from the repository root unless specified. Keep the committed root lockfile and use npm workspaces.

```sh
npm ci
npm run table
```

Open the Vite URL, normally [localhost:5173](http://localhost:5173). The first launch prepares art. No accounts, API keys or external art servers are needed.

1. Choose a mode, name the seats and pick a dealer. Opposite seats share a team. Select **Deal cards**.
2. Pass the device to the named player. **Reveal hand** lets them inspect their seven cards and choose a class. Classes reveal together. The dealer sets the starting color if the field is wild.
3. Select a painting to inspect it. **Play** opens a separate confirmation with the required targets and colors. You can draw even with a legal play, then play any eligible card or end the turn. **Discard** uses an available Knight or Priest zero outside the normal play.
4. Follow each handoff, even during another player's turn. A closed decision remains available under **Resolve decision**. The local game has no timer. **Combat history** shows the current player's filtered log.
5. An empty hand can still trigger an interrupt. Free-for-all play continues for placements. A team wins together. **Rematch** keeps seats and dealer with a new seed and fresh classes.

**Sound and motion.** The music button opens independent ambience and effects levels, mute and a reduced-motion switch. The browser remembers these settings. Sound starts with your first button press. A hidden tab pauses the score. The game uses the device's reduced-motion preference automatically.

The table deals and flips cards in perspective. A public play can cross the handoff curtain with its class emblem, impact and dice. The first six dice of the first roll appear on the table. Open **Combat history** for the complete sequence, modifiers and totals. You can reveal the next hand immediately to skip the effect.

![Frenzy resolves during a private handoff](docs/frenzy.jpg)

**Saves** selects the destination for subsequent autosaves. Export before overwriting a slot or clearing browser storage. Importing a compatible file replays accepted actions before replacing the game. Keep files private. Anyone with access to the browser profile or match log can reconstruct all hands. The handoff screen protects against accidental disclosure on a shared device.

The **Opening inspector** link opens the original four-seat preview at `?inspector` with unrestricted seat switching, the SABLE deal, v1 files, performance metrics and the 54-face gallery. It runs independently of your match.

### Build and serve

```sh
npm run build
npm exec -w @tetrad/table -- vite preview --host 127.0.0.1 --port 4173
```

Serve `apps/table/dist/` over HTTP. Copy the entire directory including worker chunks, fonts and reference images. Opening the HTML directly from disk can prevent module workers from loading. A static build still needs to be served until offline installation ships.

For the standalone container, run the following instead of Vite preview.

```sh
docker compose -f compose.table.yml up --build
```

Open [localhost:4173](http://localhost:4173). Set `TABLE_PORT` to change the host port. Stop with `docker compose -f compose.table.yml down`. Keep 4173 free for the browser tests.

## Full matches

Use two terminals after the root install.

```sh
# Terminal 1
npm start -w @tetrad/server
```

```sh
# Terminal 2
npm run web -w @tetrad/client
```

Open Expo's printed web URL, typically port 8081. Enter a name and the server address, normally `ws://localhost:8080`. Choose free-for-all or teams and create a room. Other players join using the four-letter code and the server machine's LAN address. The host starts the match. Teams pair opposite seats.

For two independent browser sessions on one machine, run the helper instead of the two commands above.

```sh
bash scripts/dev-two-players.sh
```

Open [localhost:3001](http://localhost:3001) and [localhost:3002](http://localhost:3002). Two origins keep resume tokens separate. The helper builds Expo, starts the server and serves static files with Python 3 or a fallback server. Ctrl+C stops it. Use `SKIP_BUILD=1` only when the export is current. Override `SERVER_PORT`, `CLIENT1_PORT` and `CLIENT2_PORT` as needed. Enter the correct WebSocket port in the client.

The root `docker compose up --build` configuration runs the server on 8080 and four Expo web origins on 3001–3004. It uses the named `games` volume. This stack is separate from `compose.table.yml`. Use a trusted development network. The supplied server uses plain WebSockets. A public deployment needs additional review, including TLS, access control and limits on paid bot creation.

### Configuration and optional tools

| Name | Use |
| --- | --- |
| `PORT` | Node match server port, default 8080 |
| `TETRAD_LOG_DIR` | Match log directory, default `./games` relative to the server process. Set an absolute path to avoid ambiguity. The two-player script explicitly uses the repository's games directory. |
| `CHROMIUM_PATH` | Optional browser executable override for Playwright, useful on Arch |
| `OPENROUTER_API_KEY` | Only for optional LLM play. The server uses it when spawning bot processes. Keep it out of client bundles, tracked files and shared logs. |
| `BOT_MODELS` | Comma-separated server override for the bot model list |

The [bot client](bot-client/README.md) and [auto-battler](auto_battler/README.md) have independent installs and lockfiles. Root tests and audits do not cover them. The harness uses the real server, connects two LLM players and writes game and survey data. These tools can send game state to a provider and incur charges. Human matches and the browser preview need neither tool.

```sh
# Optional, only for working on the LLM tools
npm ci --prefix bot-client
npm ci --prefix auto_battler
npm run typecheck --prefix bot-client
npm run typecheck --prefix auto_battler
```

## How the code fits together

| Area | Files and responsibilities |
| --- | --- |
| Rules | [Engine entry points](packages/engine/src/index.ts), [types](packages/engine/src/types.ts), [deck](packages/engine/src/cards.ts), [state](packages/engine/src/state.ts), [RNG](packages/engine/src/rng.ts) |
| Resolution | [Action handling and operation stack](packages/engine/src/engine.ts), [combat](packages/engine/src/combat.ts), [effects](packages/engine/src/effects.ts), [classes](packages/engine/src/classes/index.ts) |
| Per-player output | [Legal action hints](packages/engine/src/legality.ts), [redacted views and events](packages/engine/src/redact.ts) |
| Illustrated table | [Match](apps/table/src/Match.svelte), [worker](apps/table/src/match.worker.ts), [session](apps/table/src/match.ts), [opening inspector](apps/table/src/App.svelte), [card component](apps/table/src/Card.svelte), [deck renderer](apps/table/src/stage.ts) |
| Card copy | [Class descriptions](packages/engine/src/abilityText.ts) shared by both clients, [browser face selection](apps/table/src/face.ts), [Expo display helpers](apps/client/src/types.ts) |
| Existing multiplayer | [Room authority](packages/server/src/room.ts), [wire types](packages/server/src/protocol.ts), [socket routing](packages/server/src/server.ts), [Expo store](apps/client/src/store.tsx), [play sheet](apps/client/src/PlaySheet.tsx) |

### Trace an action

1. `initialState(config, seed)` creates the shuffled deck and opening. The game state owns the RNG. Use scripted dice in fixtures.
2. `legalActions(state, viewer)` describes available inputs. `applyAction(state, action)` validates the command and returns a new state and events on success, or a rule error. Commit only accepted actions.
3. The serializable operation stack resolves effects. A pending decision can belong to someone other than the turn owner. Resume with its exact ID, owner and choice. The server applies the recorded default after 45 seconds unless configured otherwise.
4. Project each view through `redact`, `eventsFor` and `legalActions`. Keep the full state, RNG and private action history with the authority. Render events in order without using animation timing to decide a result.
5. The match worker retains state and checks command IDs, versions and seat ownership. During handoff it withholds views and events until the next player reveals. Explicit save requests serialize the log separately.

### Saved data

| Format | Contents | Limits |
| --- | --- | --- |
| Opening JSON v1 | Version, seed, fixed four-seat config, up to four accepted class choices | UI size limit 16 KiB. Seed uses 1–48 ASCII letters, digits, underscores or hyphens. The current parser compares the serialized config exactly. Use exported files. |
| Local match JSON v2 | Rules revision, config, seed, actions and corruption checksum | 4 MiB and 25,000 actions on import. The checksum detects edits but provides no authentication. |
| Server JSONL | Header with seed and config, then one accepted action per line, including default decisions | Best-effort append. Local import supports logs compatible with the local configuration, seat order and action validation. These logs cannot restore a running room by themselves. |
| Resume token | Seat identity for reconnecting to a live room | A server restart loses in-memory rooms. Avoid sharing tokens. |

The v1 loader replays a candidate before replacing the current opening. Preserve that behavior for future save formats. See [replay tests](packages/engine/tests/fuzz.test.ts).

### Developer sandbox

Run `node --import tsx apps/table/scripts/sandbox.ts SABLE` from the root. This isolated terminal session reveals every hand. Use `class p0 knight` through seat p3 to begin. Inspect `state` or `legal p0`. Use `step {"type":"drawCard","player":"p0"}` for one engine action, `rewind` to undo one command and `fixture` to print a reproducible command list. The sandbox also supports scripted dice, HP, physical card transfers and forced turn changes. These direct edits bypass normal gameplay and produce no loadable match save.

## Verification

```sh
npx playwright install chromium
npm run verify
npm run build:web -w @tetrad/client
```

On Arch with Chromium installed, use `CHROMIUM_PATH=/usr/bin/chromium npm run verify` instead of downloading another browser. The root verification script runs workspace type checks, tests, the illustrated production build and Playwright against that build. The Expo export is separate.

| For a smaller check | Command |
| --- | --- |
| Engine rules and replay | `npm test -w @tetrad/engine` |
| Rooms and real sockets | `npm test -w @tetrad/server` |
| Headless opening and face mapping | `npm test -w @tetrad/table` |
| Browser interaction after building | `npm run smoke -w @tetrad/table` |
| Types across all workspaces | `npm run typecheck` |
| Dependency health | `npm ls --all` and `npm audit` |
| Refresh art during development | `npm run assets -w @tetrad/table` |

### When something fails

- **Missing art** — check the face key and square WebP dimensions in [Art/Illustrations](Art/Illustrations). See [asset preparation](STYLE.md#asset-preparation).
- **Vite or Playwright cannot bind** — stop any service on 4173. The socket tests also use 18923. Avoid running two copies of those suites at once.
- **No GPU acceleration** — open the pulse panel. Canvas 2D is a supported fallback. An idle table deliberately stops drawing.
- **An action disappears after a wild opening** — inspect the dealer's pending decision before checking for a draw. A match can already report `playing` while waiting for that choice.
- **Different results from a replay** — compare engine revision, seed, config, accepted commands and the first differing state. Never apply random outcomes a second time.

When changing a class, update the rule definition, any specialized effect or decision handlers, legality, redaction, shared copy, art mapping and both clients as applicable. Add a deterministic fixture. Review the [handoff checklist](TODO.md#before-finishing-a-change) before opening a pull request.
