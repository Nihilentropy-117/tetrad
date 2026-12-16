# Tetrad style guide

**A player should be able to read the field, compare cards and choose an action at normal browser zoom.** Keep illustrations separate from typography. Set the effect as live text. Give the table the weight of a physical game with deep green felt, thin brass edges and a restrained celestial motif.

This is the reference for `apps/table`. The opening below lives in the separate inspector. Sections marked **planned** describe work for later phases. The Expo client is a useful interaction reference. Keep its existing matches working while building the illustrated table.

![Opening deal at 1280 by 800](docs/opening.jpg)

## What to protect

1. Show the card's color and rank or type, artwork, relevant ability name and complete effect together. A player should never need to zoom, hover, long-press or open a dialog to learn the effect.
2. Keep hand cards upright, separate and in stable order. An earlier rotated fan covered the text and broke the thin gold borders into visible steps. Preserve the straight edges during dealing and focus changes.
3. Use the hand-painted fantasy scenes as text-free illustrations. Draw the rank badge, suit, class, ability and rules with HTML and CSS. Never bake lettering or numerals into artwork. The decorative card back has its own design.
4. Keep the field and the viewer's hand visually distinct. A Red 4 on the opening field shows the Knight reference. It does not mean anyone just cast For Me Alone.
5. Give the player time to read. Reduce decoration before reducing text size. Let long effects wrap. Allow vertical page growth and horizontal hand navigation.
6. Use one strong primary action. Keep secondary controls within reach and show their purpose through labels or accessible names. Every visible control should work.

## Where each layer lives

| Layer | Implementation | Responsibility |
| --- | --- | --- |
| Table | [table.css](apps/table/src/table.css) and [App.svelte](apps/table/src/App.svelte) | Green radial background, fine grain, brass seal, header, active field, hand, footer and dialogs |
| Face-up card | [Card.svelte](apps/table/src/Card.svelte) | Semantic button, native image, readable text, field and hand variants |
| Card meaning | [face.ts](apps/table/src/face.ts) and [abilityText.ts](packages/engine/src/abilityText.ts) | Map a physical ID to its illustration and class-aware description |
| Card back | [art.ts](apps/table/src/art.ts) | Draw the gold frame, guilloché, compass and stars once on a 400 × 560 backing canvas |
| Deck | [stage.ts](apps/table/src/stage.ts) and [gpu.ts](apps/table/src/gpu.ts) | Draw four offset backs from one texture. Animate briefly, then idle. |
| Source processing | [assets.ts](apps/table/scripts/assets.ts) | Validate and copy the paintings and local license files |

Keep semantic UI in Svelte. Use GPU layers for art, light and motion that benefit from them. A missed frame must never change an attack, hide a decision or advance the turn.

## Materials and color

The brightest objects are the active cards and the primary control. Use the table's central light to separate the field from the dark edge. Keep grain and line work faint under text. Limit gold to frames, titles, separators, important controls and focus.

| Current role | Value |
| --- | --- |
| Felt, center through edge | `#18534c` → `#0d3434` → `#07191c` |
| Header and footer wash | `#06131599` |
| Main text and muted labels | `#f6ead0` and `#c1d3c9` |
| Gold and translucent dividers | `#deb978` and `#bc9b5c66` |
| Active control | `#ffe6ae` → `#cca15a` with `#251e15` text |
| Card rim, ability heading and description | `#e7c588`, `#ffe1a6`, `#faf4e9` |
| Card bottom and focus outline | `#081215` and `#ffdea5` |
| Local connection indicator and errors | `#6de2b6` and `#ffb2a0` |

| Suit | Identity ink | Card ground | Odd / even | Planned signature |
| --- | --- | --- | --- | --- |
| Red | `#ffaf98` | `#591f20` | Zerker / Knight | Garnet, iron, ember and impact |
| Blue | `#9cd6ff` | `#143765` | Warlock / Sorcerer | Sapphire, silver, spectral lines and arcs |
| Green | `#98edac` | `#144733` | Thief / Scout | Emerald, dark wood, smoke and trajectories |
| Yellow | `#ffda81` | `#603906` | Priest / Paladin | Amber, ivory, glass and radiant barriers |
| Wild | `#bba2dc` | `#321f44` | All classes | Preserve the multicolor illustration. Show the chosen field color separately. |

Purple distinguishes the wild frame. It cannot become a fifth active color. Reserve red and green for the actual printed suits where possible. Pair an error with text and an icon, and pair a valid target with a shape or outline. Color alone cannot convey legality.

**Planned color changes.** On a real color-change event, send light from the field toward the affected seats. Keep the name and symbol of the active color visible when motion is disabled. Follow actual expiration events. The acting player's effects may remain until turn end, and choosing the same wild color produces no change.

## Typography and writing

| Element | Current treatment |
| --- | --- |
| Wordmark | Cinzel 600, 27 px desktop, wide tracking |
| Screen title | Cinzel 600, 24 px desktop |
| Fine labels | Inter 500, generally 11 px, uppercase with extra tracking |
| General controls and body | Inter 500, 15 px base |
| Hand identity | Gold-edged rank shield on the left, centered Cinzel class name and a glass suit orb on the right |
| Ability | Bold Georgia with serif fallback, 17 px hand and 21 px wide field |
| Effect | Inter 500, 13–15 px hand with 1.34 line height, 13–16 px field |
| Focus | 2 px light outline with 3 px offset, visible beyond the frame |

Cinzel and Inter load locally through Fontsource. Georgia uses the platform serif fallback where unavailable. Check layout on Arch without proprietary fonts. Keep the wordmark treatment out of paragraphs, dice expressions and combat logs.

- Use the engine vocabulary consistently. Write **Stun**, **Counter**, **Rally**, **Advantage**, **Inspiration** and **Tetrad**. Exceed is the older printed name for Inspiration.
- Name the action, target and result. Include timing, duration, save threshold, retained attack and exceptions when they affect the choice. Preserve dice expressions such as `2d6+4`.
- Separate a preview from a resolved result. “Deal 2d6+1” describes a choice. “Life Drain dealt 8 and restored 8 HP” describes an observed outcome. Use actual applied values.
- Show readable player names, including a seat number when names collide. Technical IDs, seeds, action payloads and timings belong in the inspector.
- Phrase validation near the relevant control. “Choose two different enemies” helps someone finish a move. Preserve valid selections after a rejection.

## Card composition and meaning

A hand card reads from top to bottom. Place identity above the complete illustration, then the ability title and description. The field card reads left to right with art occupying 42% on desktop and 37% on phones. Both variants use the same component. Keep the one-pixel brass rim, dark inner stroke, second inset line, 10 px corner radius and restrained shadow.

| Context | What the player sees |
| --- | --- |
| Before a class choice | Preview the unique matching class when one exists. Use the shared rule for multi-class cards. |
| Own hand after selection | Use the viewer's class and the engine's `abilityKeyFor` result. A Blue 1 shows Life Drain to a Warlock and a standard attack to a Scout. |
| Opening field | Show the original reference independent of the viewing seat. No ability, attack or punitive draw fires. |
| Played field, planned | Use the acting player's resolved context, including copied abilities and declared colors. Preserve printed identity and label any changed field color. |
| Inspection | Show a larger painting with the same class-aware HTML description. The book button browses the full deck independent of the current class. Keep inspection available when a card cannot be played. |
| Hidden card, planned | Show a common back and permitted count only. Omit private labels, alternate text, URLs and tooltips from other players' views. |

Match eligibility and actual effects can differ. A status may lock a matching card, suppress an ability or redirect a target. The hand gives a description. Legal actions and outcomes come from the engine. For special cards with a class effect, review both the shared behavior and the class replacement before changing copy.

## Asset preparation

The browser uses [54 text-free paintings](Art/Illustrations) in WebP format. The original move and class prints remain archived under Art. The Expo client has its own assets.

1. Keep each image square, at least 400 px per side, with a strong central silhouette. Preserve breathing room for the upper-left rank badge and narrow hand layouts. The current set is 406 × 406. Use richly lit fantasy paintings with distinct suit colors, matching characters and a bold focal point. Keep borders, letters, digits, labels and rules out of the image.
2. Name the file by face. Both physical copies of Blue 1 use `blue-1.webp`. Zero uses `blue-0.webp`. The wild keys are `wild-advantage` and `wild-inspiration`. Keep physical IDs for gameplay, selection, locks and transfers.
3. Replace a single file in `Art/Illustrations/` and run `npm run assets -w @tetrad/table`. The generator validates every standard deck key and copies the image without recompression to `apps/table/public/reference/<face>-art.webp`. That directory is regenerated. It also contains local font licenses.
4. Edit shared ability names and effects in `packages/engine/src/abilityText.ts`, common card descriptions in `apps/table/src/face.ts` and the rank badge in `Card.svelte`. Copy edits do not require new images. Actual rules live in the engine.
5. Open the book in the header. Check all 54 illustrations with the selector or arrow controls. Check a real deal at desktop and phone widths. Selecting an in-hand card should retain the player's class-specific interpretation. Opening field and gallery cards use neutral previews.
6. These original AI-generated game illustrations were prepared for Tetrad as six sets of nine, separated into individual paintings and encoded as WebP. Future external assets need creator, source, license, modifications and credit information. Package required notices locally. No runtime dependency on an art CDN.

## Opening inspector layout and controls

- **Desktop.** A 74 px header holds the brand, phase and tools. Center the deck beside the wider field. Show the seat and hand count above the cards. The 78 px footer groups seat selection, primary action and deal controls. The opening hand fits seven at 1280 × 800 with the reference seed.
- **Hand.** Desktop cards range from 164 to 228 px wide. Use 12 px gaps and 16 px scroll padding. Cards share row height and wrap text naturally. The game has no hand limit. Measure overflow from the rendered row and retest after a resize, class selection, draw or swap.
- **At 810 px and below.** Cards range from 143 to 185 px. The footer uses two rows. Put the primary action across the lower row and keep the seat and deal controls above it.
- **At 620 px and below.** Reduce the deck to 66–100 px, preserve field text at 13 px and keep a simplified header. Hide the decorative mark at very small widths before sacrificing a control.
- **Navigation.** Swipe, horizontal scrolling and step buttons reach every card. Disable the appropriate arrow at either end. Restore keyboard focus after inspection. Keep selected cards in view without snapping the hand to its start on every event.
- **Dialogs.** Keep the current 430 px maximum for short dialogs. Use a larger dedicated layout for multi-card ordering or target allocation. Keep close and cancel distinct from committing a game action.

## Local match controls

![Live team table at 1366 CSS pixels wide](docs/local-table.jpg)

The match uses a roster above the public field and an action bar above the private hand. Gold outlines mark the turn owner. The bar names the controller, including stolen turns. Class portraits reuse crops from the text-free paintings. Preserve the text labels when changing portraits. Narrow layouts wrap seats into pairs and collapse recent events to one line with access to the complete log.

Show turn direction, controlling player, active color, field rank, opposing hand counts, HP, effects and available actions at a glance. Distinguish a stolen turn from a normal turn. Keep status details accessible without covering the hand.

Use a clear selection state with a border and label. Show the action summary, target count, legal targets, any separate attack target and dice consequences before confirmation. Keep inspection separate from play. A tap intended to read a card must never commit a move. Display waiting, reconnecting, eliminated and finished states explicitly.

During local handoff, remove the outgoing private hand and log from the UI. Show only the receiving seat and a deliberate reveal action. Restore focus to its prompt. Test keyboard navigation, text zoom, touch without hover and reduced motion. Aim for 44 px touch targets on new controls and audit existing compact buttons.

## Motion, anti-aliasing and audio

**Current behavior.** Hand cards enter over 280 ms from 16 px below, staggered by 40 ms. Hover lifts a card 3 px on devices with hover. The deck uses a 520 ms animation. Reduced motion skips entrance movement. The texture uses mipmaps, antialiasing and a device pixel ratio capped at 2. Canvas 2D has the same density cap. Resize and deal invalidate the renderer. Stop requesting frames once motion ends.

**Edge quality checks.** Look at the actual browser at 100% zoom at 1× and 2× device density. Check the top corners, parallel inset lines, small numerals and gold star points. Keep live text at its final size. Avoid fractional rotations, whole-hand scaling and repeated bitmap resampling. If a future flight animation tilts a card, sample a high-resolution texture, filter minification, check intermediate frames and settle on an upright face. Compare GPU and fallback captures before accepting the change.

**Local presentation.** Keep labels upright at rest. Card flights and dice use CSS perspective with a separate back face. Use the handoff area for public impacts. Keep the next seat name and reveal button clear. The deck renderer sleeps between updates. A separate particle layer runs at a lower idle cadence and stops when motion is reduced or the tab is hidden. Use the music button for independent ambience and effects gain. The score uses Web Audio with no external samples.

**Remaining effects.** Order motion by engine event. Start with draw, shuffle, play, targets, dice, saves, damage, healing, prevention and expiration. Add larger class-specific effects after the interactions work. A thrown die lands on the logged result. Skipping or accelerating presentation must preserve all decisions, event order and the final state.

| Class | Motion and sound direction |
| --- | --- |
| Zerker | Heavy impacts, brief red pulses and a rising rage beat |
| Knight | Interlocking plates, shield outlines and a metallic catch |
| Warlock | Spectral links, draining light and a low sustained tone |
| Sorcerer | Branching arcs, shifting geometry and bright pitch bends |
| Thief | A short smoke trail, quick swaps and muted paper sounds |
| Scout | Clean trajectory lines, ricochet ticks and precise landings |
| Priest | Candlelight, fine halos and a soft chime |
| Paladin | Faceted barriers, gold reflections and a resonant bell |

Keep the hand readable through screen effects. Offer separate music and effects levels, mute, reduced motion and speed controls. Supply a visual equivalent for every meaningful cue. Respect browser audio activation. A pending choice must take priority over ambient effects.

## Review before merging

- [ ] Compare `SABLE` at 1280 × 800, 1440 × 900 at 2×, 390 × 844 and a narrow 320 px viewport. Check short landscape screens and large text as well.
- [ ] Inspect every color, both wilds, a zero, a duplicate pair, long effects and the last card of an overflowing hand. Verify both ends of the scroll range.
- [ ] Test mouse, keyboard, touch, reduced motion and Canvas fallback. Verify focus visibility and no accidental play or hidden information.
- [ ] Check idle rendering, asset failures, frame times and memory across repeated deals. The FPS readout samples the deck only. A 60 FPS gameplay target still needs actual device measurements.
- [ ] Run the [verification commands](README.md#verification). Update the screenshot from a real build when composition changes. Record viewport, density, seed and any untested devices in the pull request.
