# Tetrad development handoff

**Resume at Phase 3.** Local matches now run from setup through victory, replay and rematch. Exercise the remaining class pairings and private prompts with fixed seeds. Start with last-card Priest interruptions, dying Knights and stolen turns. Check that expired information stays out of other seats’ hands, labels and logs.

The Phase 2 browser fixtures use all Zerkers, default dealer and the first available play. Seed `test96` ends a two-seat free-for-all by empty hand. Seed `test42` ends four-seat teams by elimination. See [browser tests](apps/table/e2e/match.spec.ts) and [worker tests](apps/table/tests/match.test.ts). The separate [sandbox](apps/table/scripts/sandbox.ts) can generate fixtures. Exhaustive rules validation, real phones, Firefox and Safari remain open.

## First five minutes

1. Run `git status -sb` and `git log -5 --oneline`. Preserve work already in progress. Read repository instructions and inspect the diff against the current base.
2. Read [README](README.md) for commands and client boundaries, [STYLE](STYLE.md) for design constraints, [ROADMAP](ROADMAP.md) for release order and [DESIGN](DESIGN.md) for rules. Start with DESIGN §§1.2–1.7 and §§2.1–2.2. Some early planning text predates the working engine.
3. Use Node 24 and npm. Run `npm ci` after a fresh checkout or lockfile change. Run `npm run table`. Check both the live game and the separate SABLE opening inspector.
4. Read [match session](apps/table/src/match.ts), [worker](apps/table/src/match.worker.ts), [input validation](apps/table/src/inputs.ts), [engine types](packages/engine/src/types.ts), [legality](packages/engine/src/legality.ts), [redaction](packages/engine/src/redact.ts) and [room authority](packages/server/src/room.ts). Compare the existing [Expo table](apps/client/src/Table.tsx), [play sheet](apps/client/src/PlaySheet.tsx) and [decision UI](apps/client/src/components.tsx).
5. Establish a passing baseline. See [verification](README.md#verification). When a rule appears wrong, reproduce it with a fixed seed and accepted action sequence. Record the first divergent state, the rule ID and the expected result.

## Product commitments

- One to four human players in a browser. One person can play against local computer opponents. Preserve engine support for 2–8 seats. Support free-for-all and four-seat teams.
- Aim for a beautiful, responsive physical tabletop. The 54 text-free paintings and readable in-place card text define its identity. Never generate labels, ranks or rules into the artwork. Keep cards upright, legible and separate. Support touch and keyboard. All essential information must survive reduced motion and disabled effects.
- No mandatory account, application backend, LLM, external asset host or API key. Keep a static deployment path. Offline installation and peer discovery are separate problems.
- Local authority first. Online games use a trusted peer host, filtered views, optional signaling and manual connection exchange. TURN can relay traffic when direct connectivity fails. Preserve the existing WebSocket mode independently.
- One deterministic TypeScript rules implementation. No duplicated combat rules in Svelte, animation code, servers or bots. Keep the engine free of framework, clock, network and browser dependencies.
- Keep the existing match client usable until the new table has demonstrated equivalent coverage. Preserve the LLM tools as optional experiments.
- Continue using npm workspaces and the root lockfile. The deployed stack is Svelte, Vite, TypeScript, PixiJS, Canvas 2D fallback and local fonts. Earlier ideas such as GSAP, Howler, Three.js, MessagePack and IndexedDB wrappers remain optional implementation choices.

## Completed baseline

- [x] [PR 5](https://github.com/Nihilentropy-117/tetrad/pull/5) added the table workspace, seeded opening, worker boundary, four seats, eight class choices, simultaneous reveal, v1 files, rendering diagnostics, standalone Compose build and browser tests.
- [x] [PR 6](https://github.com/Nihilentropy-117/tetrad/pull/6) upgraded Expo, React Native, React, Vitest, sharp and ws. Preserved the real-socket dealer decision test. The root install and audit were clean at that checkpoint. Recheck after any dependency change.
- [x] [PR 7](https://github.com/Nihilentropy-117/tetrad/pull/7) extracted 54 original illustrations, shared class copy between clients, added readable native text, removed the angled overlapping fan, enabled deck mipmaps and added narrow-screen hand navigation.
- [x] The browser uses separate paintings, HTML rank badges, editable ability text and a full-deck gallery. The original printed files remain archived.
- [x] Existing engine owns 108 physical cards, class definitions, RNG, serializable resolution operations, action validation, redaction and rule tests. Existing WebSocket server supports rooms, reconnect, deadlines and JSONL logging. Existing Expo client plays full games.
- [x] Baseline verification on Node 24 includes 55 engine, 9 server, 6 headless table and 3 Chromium tests, workspace type checks, the production table build and Expo web export. Test counts describe this revision only.
- [ ] Still unverified at this checkpoint — Docker launches in the current environment, native iOS/Android packages, real-device performance, Firefox and Safari parity. Keep these claims separate from Chromium emulation.

## Phase 2 · Complete local play

### 2A · Worker match session

- [x] Introduce a match configuration for two, three and four human seats. Validate seat IDs, names, order, dealer and mode. Require four active seats for teams. Keep the local opening fixture unchanged.
- [x] Start one authoritative state with `initialState(config, seed)`. Retain it between commands in the worker. The separate inspector still rebuilds each opening. Reserve replay for reconstruction, tests and explicit review.
- [x] Define typed requests for setup, ready/handoff, action submission, save, restore and rematch. Give commands an ID and expected state version. Bind the actor to the active session seat. Reject malformed, repeated, stale or wrong-seat submissions without mutation.
- [x] On success commit the engine reply once, increment the version once and append the accepted action once. Return a filtered view, legal hints and filtered events. On rejection retain the old state, log and version. Return the rule code and useful message. Preserve outstanding prompts.
- [x] Design the match update around the server's existing state message. Include the current version, viewer-specific `PlayerView`, `ActionSpec[]`, visible events and an optional deadline. Do not send RNG, seed, full stack, other hands or recovery tokens in ordinary updates.
- [x] Determine the next input owner in order. Handle finished state, a pending decision, unchosen seats during class selection, then `actingPlayer`. The turn owner and person controlling the turn may differ. Recheck after every accepted action. A decision can transfer control repeatedly during one turn.
- [x] Keep local handoff deliberate. Remove outgoing private content, selections, dialogs and private log entries before showing “Pass to Seat 2”. Require the next seat to reveal its view. Keep unrestricted seat switching in an explicitly labeled inspector. A shared device cannot guarantee secrecy against a determined operator.
- [x] Add headless tests for normal and wild starts, simultaneous class reveal, class duplicates, a complete turn, a private cross-seat decision, illegal retry, duplicate command and deterministic restore. Assert state equality and redaction, not just success flags.

**First passing scenario.** Pick two classes, settle any dealer prompt, confirm that only the actor can draw, draw once, decline the play and verify the next seat can act. Reload the accepted action log into a fresh session and compare the state including RNG. Then run the same commands through the room implementation with equivalent config.

### 2B · Turn controls and field

- [x] Add seat names, portraits, current and maximum HP, hand counts, team markers, turn direction, controlling seat, statuses and placement. Keep private hands out of the DOM. Distinguish a dead player from a winner, spectator or disconnected player.
- [x] Display draw pile, field, active color, active rank and under-field count. Use the engine's effective numbers for Stun, Counter and Rally. Show a wild's chosen color separately from its printed face.
- [x] Keep the opening field inert. For later plays capture the public actor and resolved ability when the play happens. The current viewer's class cannot explain a previous player's move. Preserve actor context through redraws, stolen turns, copies and reconnects.
- [x] Split inspect from select/play. Consume the current viewer's legal hints. Keep blocked cards readable and explain why an action is unavailable when that reason is public. Do not use `describeCard` as an authorization check.
- [x] Implement draw, play, decline after drawing, concede with confirmation, and the proactive `anytime` action. Drawing with a playable card is legal. After a draw, any playable card in hand may be used. Never force the draw itself to be played.
- [x] Build target selection from `needs.targets`, including count and eligibility. Handle a distinct `attackTarget`, wild `chosenColor`, declared colors and special parameters. Cancel a draft without consuming a card. Revalidate drafts if the version changes.
- [x] Render a filtered chronological log for rolls, save thresholds, damage modifiers, prevention, HP changes, healing, draws, skips, status application and expiry. Preserve a readable condensed mode. Record actual outcomes instead of recomputing them in the view.
- [x] Keep the chosen physical card stable across duplicate faces, scrolling, target selection and failed plays. Support no cards, one card, seven cards and a hand larger than the viewport. Preserve swipe, step buttons, focus and visible text.

### 2C · Decisions, interrupts and special inputs

Use `DecisionRequest.id`, `player`, `kind`, `prompt`, `options` and `default`. Submit `decide` with the exact decision ID and typed choice. Inspect each handler in [engine.ts](packages/engine/src/engine.ts) and [effects.ts](packages/engine/src/effects.ts) for actual shapes. The following inventory is a starting point for the renderer and tests.

| Family | Current kinds | Required affordance |
| --- | --- | --- |
| Color and guessing | `chooseColor`, `guessColor` | Named suit choices with symbols and keyboard access |
| Protected targets | `reflect`, `flameMove`, `strikeTargets` | Eligible entities, optional choices and ordered repeats where allowed |
| Private cards | `giveCard`, `pickCard`, `pickIndex`, `fingerDiscount` | Show only authorized faces. Concealed selections use safe positions. |
| Selection and ordering | `discard2`, `arrange`, `scoutReturn` | Count, explicit top-of-deck direction, move earlier/later and confirm |
| Allocation | `healSplit`, `fateAssign` | Show remaining total and recipient constraints |
| Branches | `dispelBranch`, `wishOption`, `wishSwap`, `wishHealDmg`, `wishGuard` | Show the resolved roll first. Render legal branches and choices separately. |
| Interrupts | `kn0Window`, `pr0Window`, `deathAnytime` | Name the consequence and distinguish use, decline and automatic default |

- [ ] Inventory any dynamically constructed prompts. Test every kind with a valid choice, invalid choice, cancellation where allowed, default and restoration mid-prompt. Do not silently accept an unknown kind or auto-answer it in the UI.
- [x] Separate pre-play extras from post-roll decisions. Cover copied class/key/targets, a given card, healing portions and allocation, revive or forced-draw targets, color/number reveal criteria and Thief declarations. Replace fragile parsing of free-form extra descriptions with typed inputs as needed.
- [x] In local games provide deliberate decision handoff without an implicit timeout while passing the device. In timed rooms the authority owns the deadline and applies defaults as logged actions. Ignore stale timers after an answer. Keep ordinary turn controls locked while a decision is pending.
- [ ] Verify private reveals, locked cards, changed ownership, hidden hands, temporary control, deck rearrangement and removal of expired knowledge. A viewer must never learn an unseen face through a tooltip, animation, event payload, cached overlay or accessibility label.
- [ ] Test the complete last-card interrupt before showing victory. Test death-triggered discard, self-revival, removal of sourced effects, active order, team win, remaining free-for-all placements, concession and rematch.

### 2D · Saves, replays and developer tools

- [x] Preserve v1 opening export/import and its failure behavior. Give full matches a distinct version with a rules revision, seed, config and ordered accepted actions. Store enough state to resume any pending choice exactly. Keep animation state disposable.
- [x] Validate size, structure, actor, action shape, decision IDs and legal replay before replacing the current session. Reject unsupported versions, corruption and missing actions with a useful recovery message. Test truncated files and rollback. Never trust a raw state dump from a peer.
- [x] Add local autosave slots and explicit export, restore, rematch and delete controls. Preserve the last good save if quota or serialization fails. Support the server's JSONL as a separate replay source only after validating its header and command log.
- [x] Build a development-only sandbox for scripted dice, card injection, class and HP changes, stack/effect inspection, turn controls, stepping, rewind and minimal failure fixtures. Keep modified games distinct from ordinary replays. Exclude privileged tools from live peer sessions.

### 2E · Results and rematches

- [x] Show victory, defeat and placements. Restore finished games and reset class choices, statuses, prompts and private views on rematch.

**Phase 2 verification.** Node 24, 57 engine tests, 9 server tests, 33 headless table tests and 7 Chromium 158 browser tests. Both match fixtures completed using only browser controls. Both restored their finished results and rematched. A 390 × 844 browser restored a pending wild opening and reordered Scout draws. Headless tests compare full state including RNG and reject stale, duplicate and invalid input. The 22 prompt shapes have positive and negative validation cases. The remaining unchecked items above track exhaustive Phase 3 coverage.

## Phase 3 · Rules and interaction coverage

Start coverage with each Phase 2 change. Use this phase to close the gaps. Keep the following distinctions visible when interpreting the designer's rulings.

| Issue | Current baseline and next check |
| --- | --- |
| Dealer selection | S1 describes a roll and dealer choice. Local setup allows manual dealer selection. The inspector and server fix the last active seat as dealer. Preserve the known fixture. Implement and log the canonical setup or document an agreed alternative before calling it complete. |
| Wild opener | The phase may already be `playing` while the dealer still has `chooseColor`. Wait for the actual pending choice. Neither a free attack nor a first color-change tick should occur. |
| Arcane Influence | C3 describes post-roll interaction. Revised M6 specifies automatic ±2 based on relationship. Verify the current modifier path. Keep the default and settle the override contract before exposing a live choice. |
| Any-time wording | SP8 is broad. M9 implements proactive own-turn use and specific automatic windows. Do not invent an unrestricted reaction stack. |
| Crippling Curse | M10 hard-locks the viewed card until color changes. The original permission flow is absent. Confirm any expansion before changing legality. |
| Printed vs declared color | M13 uses declared color for matching and field color. Printed color governs the actual class trigger and bonus. Test number matches and forced declarations separately. |
| Privacy | `redact` includes the owner's hand and hands revealed by modifiers. Blind Pick currently chooses through the engine. Test what each seat can see before, during and after every selection. |
| Card descriptions | Shared descriptions are hand-authored. Check printed formulas, current class text, standard attack retention and base special effects against actual resolution. Document disagreements with a seed and rule ID. |

- [ ] Build a coverage matrix from the class registry. Include all eight classes, every ability and passive, the 28 unordered distinct pairings, reversed roles, duplicate classes and team permutations. A pair appearing in a random game alone provides little coverage.
- [ ] Zerker and Knight — test rage continuation, one versus two color changes, doubled damage, HP floor, reflection, taunts, shields, retaliation, multi-hit targeting and prevention.
- [ ] Warlock and Sorcerer — test lifesteal after mitigation, curse extension, links, blind draws, stolen turns, recursion, manipulation of rolls, each Wish branch, Dispel ownership and Inspiration draw replacement.
- [ ] Thief and Scout — test hidden swaps, guessing, declared colors, copied effects and bounded recursion, trap ownership, redirected effects, hand refresh, deck order and private information.
- [ ] Priest and Paladin — test healing caps and splits, Holy interactions, revival, card-out rescue, forced draws, suppression, transferable effects and private reveals.
- [ ] Exercise A6 source-turn grace versus immediate expiry, same-color wilds, A8 source-turn ticks, C2 defender minimization, rounding, save boundaries, attacking oneself, nonstacking stuns, deck exhaustion, team targeting and last-player edge cases.
- [ ] Run the same inputs through worker and server projections. Check card conservation across hands, staging and piles, valid choice ownership, bounded resolution, identical RNG continuation, visibility and stable result ordering. Reduce every discovered failure to a replayable regression test.
- [ ] Extend the current unit, socket and Chromium suites with end-to-end match tests. Keep a small deterministic baseline for each pull request and run larger seed sweeps separately. Report seeds, versions, timeouts and failure counts.

**Phase 3 exit.** Publish the interaction matrix and unresolved ruling list. Reproduce all known failures. Resolve blocking rule or privacy defects before exposing those paths to computer opponents or peers.

## Phase 4 · Offline solo and mixed seats

- [ ] Support a human plus one to three local opponents and mixed local seats. Keep setup, class choices, decisions and action submission on the same interfaces used by humans.
- [ ] Give each bot only its filtered seat view, legal hints, observed public history and private knowledge it legitimately acquired. Use an independent seeded decision RNG. Never pass the authoritative state, deck order or game seed into policy evaluation.
- [ ] Start with a total policy that produces a legal response for every prompt and recovers from a rejected choice. Then score card-out risk, survival, damage, useful color changes, targeting, team benefit and interrupts.
- [ ] Add difficulty through controlled mistakes, greedy scoring, limited lookahead and bounded sampling of plausible unseen cards. Treat those as tuning options. Test identical decisions for identical observations when hidden cards differ.
- [ ] Run policy work off the rendering path with cancellation, deterministic budgets, pause and a safe fallback. Prevent infinite bot-only loops, stalled prompts and accidental passes through human choices.
- [ ] Track win route, seat advantage, class pairing, turns, hand sizes, match duration, rejected actions and forced defaults. Use the existing LLM harness only as a separate, explicitly requested experiment. Keep network calls and paid providers out of default tests.

**Exit.** Finish offline matches at two, three and four seats. Verify identical bot inputs give identical decisions and that no service credentials or network requests are needed.

## Phase 5 · Peer multiplayer

- [ ] Extract a transport-independent match interface. Keep local play working, preserve the authoritative WebSocket service and add reliable ordered WebRTC data channels in a host-centered star. The trusted host runs the same engine worker.
- [ ] Choose protocol and rules versions. Bind one identity to each active peer and reject incompatible clients, wrong-seat commands, invalid shapes, stale versions, duplicates and out-of-order submissions. Bound payload sizes. Return useful errors and resynchronize from the last accepted version.
- [ ] Design the lobby for one to four humans with optional bot seats, names, readiness, mode, dealer, team order and simultaneous class reveal. Define when joins close and what happens to an empty seat.
- [ ] Implement manual offer/answer exchange with completed connection candidates for a server-free route. Add copy/paste first. Test QR payload size before promising QR exchange.
- [ ] Add optional short-lived signaling rooms and expiring room codes. Keep game logic and private hands out of signaling. Use STUN where appropriate and offer configurable TURN for networks that cannot connect directly. Document relay bandwidth and the limits of manual exchange.
- [ ] Send a separate redacted snapshot, filtered events and legal hints to every viewer. Never broadcast the game seed, raw log, other players' choices, private deck order or secrets. Handle spectator visibility separately if supported.
- [ ] Implement acknowledgements, duplicate suppression, reconnect identity, stale snapshot rejection, version gaps and full filtered resync during a pending decision. Pause on host loss for the first release. Host migration is deferred until private state transfer has a design.
- [ ] Keep the existing 45-second server decision default configurable. Synchronize deadlines without letting peer clocks decide gameplay. Define disconnect grace, pause, timeout, concession and host departure behavior explicitly.
- [ ] Provide separate Docker examples for static hosting, signaling and optional coturn with deployment notes. Avoid embedding reusable relay credentials in the public bundle. Document the trusted-host model for friends.
- [ ] Exercise direct LAN, different networks, relay, interrupted signaling, duplicate inputs, slow peers, lost host, reconnect during a private prompt and mismatched versions. Test four isolated browser contexts and at least two real devices.

**Exit.** Complete one manual direct match and one room-code match, recover a peer mid-decision and verify a forced relay route. Compare the authoritative replay and every recipient's visible history.

## Phase 6 · Presentation, sound and performance

**First presentation pass shipped ahead of schedule.** See [Theatre](apps/table/src/Theatre.svelte), [particles](apps/table/src/sparks.ts) and [score](apps/table/src/score.ts). Only accepted public events feed the effects. Local play now includes moving cards, class sigils, landed dice, HP feedback, victory sparks and an original synthesized soundtrack. Try two Zerkers with seed `spell19` and play Red 3. The items below cover the broader release targets, including the remaining cue types and performance checks.

- [ ] Follow [STYLE.md](STYLE.md). Keep the illustrated faces and hand readable throughout. Establish a small reference set for colors, class motifs, portraits, table materials, motion, target highlights and UI states before producing a large asset set.
- [ ] Build an ordered presentation queue from accepted events. Allow skip, fast-forward, reduced motion, reconnect and replay without changing the authoritative outcome. Never roll dice in the renderer.
- [ ] Animate deal, draw, play, shuffle, targeting, class reveal, dice, saves, HP changes, status application and expiration, interrupt, elimination, revival and victory. Develop eight class signatures and distinct ultimate sequences. Reserve elaborate effects for important actions.
- [ ] Prototype reactive light, rune channels, foil highlights, layered portrait motion and particles behind text. Compare GPU cost and readability before adding dependencies. Keep a lower-cost fallback and an idle table that stops rendering.
- [ ] Mix cards, dice, impact, shield, spell, interface and turn cues with music ducking, volume controls and a mute option. Preserve visual cues. Review all downloaded assets, commercial permissions, credit terms and redistribution rights. Store license records with the files. No spending is assumed.
- [ ] Profile startup bytes, first usable deal, browser memory, worker latency, frame-time percentiles, input delay and idle redraws. Test repeated games and low-power devices. Aim for 60 FPS on representative desktop and phone hardware. Treat 144 FPS desktop and 30 FPS low-end modes as stretch and fallback goals until measured.
- [ ] Capture 1× and 2× desktop, portrait, short landscape and tablet references. Compare before and after for thin gold edges, missed text, overdraw, oversized textures, hover-only instructions and clipped controls. Test text scaling and suit recognition without color.

**Exit.** Play the same busy turn with normal motion, reduced motion and immediate resolution. Verify identical results, readable effects, no lost prompt, stable memory and measured performance on real hardware.

## Phase 7 · Release and maintenance

- [ ] Build the menu, guided first match, searchable rules and class reference, contextual explanations, settings, match history, replay viewer and rematch flow. Explain both victory conditions and the exception windows.
- [ ] Package an installable static PWA with a manifest, local icons and versioned offline cache. Test first install, offline relaunch, updates with a live match, interrupted downloads, low storage, save migration and recovery. Avoid mixing worker and client revisions.
- [ ] Confirm keyboard-only navigation, screen-reader descriptions, contrast, non-color suit cues, touch targets, motion and audio settings. Run Chromium, Firefox, Safari, Android and iOS browser checks. Keep native Expo packaging a separate concern.
- [ ] Add continuous verification for clean installs, workspace type checks, engine and browser tests, both web builds, link checks and an artifact smoke test. Review existing dependency overrides after upgrades. Keep tests independent of paid networks.
- [ ] Verify the standalone table image and optional services on a clean host. Confirm static subpath hosting, worker URLs, TLS configuration, service health, reconnect behavior, log ownership, backups and rollback.
- [ ] Publish release notes, deployment commands, compatibility matrix, known issues, attribution, privacy boundaries and versioned replay examples with synthetic data. Tag only after the release checks pass.

**Exit.** A fresh player can open the game, learn it, finish a solo match offline, resume a save and join a friend without creating an account. Hosts can deploy and roll back from the documented instructions.

## Before finishing a change

- [ ] Verify the actual user-visible behavior. Record tested browsers, viewport and density, seed, classes, commands and any missing coverage. Include a real screenshot when changing the layout.
- [ ] Run `npm run verify` and `npm run build:web -w @tetrad/client` for changes crossing both clients. Run focused tests during development. Check the standalone tool lockfiles separately if touching them.
- [ ] Run `git diff --check` and inspect all tracked and untracked changes. Preserve unrelated edits. Exclude generated references, build output, temporary games, bot logs, tokens, private saves and credentials.
- [ ] Update relevant checkboxes and the checkpoint above. In the handoff, record what shipped, what was only proposed, the first remaining task, tests, unresolved rulings and reproduction instructions. Keep README commands, STYLE constraints and ROADMAP milestones consistent.
- [ ] Open a focused pull request against the current base. Link prerequisites, describe behavior and limitations, and report verification. Keep the existing match path intact. Leave merging and deployment to a separate instruction.

## Deferred choices

The current plan does not require public ranked play, cheating prevention against a malicious host, eight-human browser tables, host migration, native app-store release, a custom card editor, paid assets or a full 3D rewrite. Revisit those only when the product direction changes. Keep room for alternate skins, localization and future classes without making them dependencies of the next playable match.
