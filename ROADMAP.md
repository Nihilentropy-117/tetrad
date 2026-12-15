# Tetrad browser roadmap

The next milestone is a complete local match on the illustrated table. The
engine already implements the deck, eight classes, legal actions, pending
decisions, redaction and seeded resolution. Keep those rules in one place.
`DESIGN.md` governs rulings. Compare the new table against the Expo client
and existing WebSocket server while they remain available for full games.

| Phase | Deliverable | Exit test |
| --- | --- | --- |
| 1 · Foundation | Local worker, seeded four-seat deal, class reveal, opening files, illustrated hand and field | Inspect any face without zoom, restore an opening and reproduce the same hands. |
| 2 · Local match | Play from deal to victory in the new client | Finish both a two-seat free-for-all and four-seat team match through the browser controls. Replay the same actions to the same result. |
| 3 · Interaction coverage | Verify the eight classes and private decisions | Exercise every ability, both victory paths and all 28 distinct class pairings. Preserve failing seeds as regression cases. |
| 4 · Solo play | One human and up to three local opponents | Finish a match offline with no account, API key or server. Prove that changing hidden cards while keeping an identical bot view and decision seed cannot change its choice. |
| 5 · Peer multiplayer | Two to four humans or a mixture of humans and bots | Play in separate browsers, reconnect during a pending decision and continue without double resolution. Test manual connection, room codes and relay fallback. |
| 6 · Presentation | Animation, effects, sound, touch and keyboard polish | Replay a busy four-player turn with effects enabled, reduced and skipped. End on identical state with readable hands at every quality level. |
| 7 · Release | Installable offline client, tutorial, saves, rules and deployment | Install, disconnect, resume a match and finish it. Verify Chromium, Firefox and Safari, touch devices and a fresh Docker install. |

## 2 · Build the local match in three increments

1. Replace the opening-only worker session with a match session. Feed every
   command through the existing engine. Return the active seat's redacted
   view, legal actions and filtered events. Introduce a handoff screen so
   passing the device hides the previous hand. Keep arbitrary seat switching
   in the development inspector.
2. Add field color, turn direction, seats, HP, statuses and combat log. Wire
   play, draw, decline, target choice, dealer color and special cards. Render
   the field's actual resolved effect from the acting class. The starting
   field is a reference and never fires an attack.
3. Add every pending prompt and interrupt, then elimination, scoring,
   rematch and save/resume. Version full action logs separately from v1
   opening files. Test reconnecting at a decision boundary by restoring
   from the log. Never export private state to a remote player.

## 3–5 · Prove the rules, then reuse the session

Build scripted fixtures for reflection, prevention, stolen turns, blind
hands, swaps, forced draws, color expiry, both anytime discards and
elimination during a chain. Compare the worker and server on identical
seeds and actions. Test hands larger than the screen, long ability text
and duplicate cards. Keep artwork and browser text independent of effect
resolution.

Have local bots submit the same commands as humans using only their
seat views. Keep the existing LLM auto-battler as an optional test harness.
For online play, one trusted host runs the match. Remote peers receive
only their filtered views and events through reliable WebRTC data channels.
Use monotonic command IDs, acknowledgements and a fresh filtered snapshot
on rejoin. Pause on host loss in the first release. A host can inspect
hidden state, so this mode is intended for friends.

Exchange offers manually for direct play or use an optional signaling
service for room codes. Provide TURN configuration for restrictive networks.
The existing authoritative WebSocket server can continue to run its own
matches. It does not provide WebRTC signaling today.

## 6–7 · Finish and measure

Tie animations to resolved events. Give each color a distinct shape and
sound, preserve the upright resting cards and check thin borders during
motion at 1× and 2× pixel density. Measure frame times on real hardware
before setting quality defaults. Target 60 FPS on a representative phone
and desktop with no continuous rendering at rest. Ship local assets,
credits, documented save migration and a reproducible static build.
