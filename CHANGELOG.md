# Changelog — Tune Door Game

Every update is versioned here in detail, newest first.
Each version is also kept as a Git branch (`vX.Y.Z`) so the game can be
**downgraded at any time**: redeploy any version branch in Cloudflare
(Workers → tune-door-game → Settings → Build → branch), or ask Muse to
restore that branch's files onto `main`.

Versioning: MAJOR = big rework, MINOR = new levels/features/fixes, PATCH = tiny tweaks.

---

## v1.9.0 — 2026-12-07
**Chapter 2 completed (Missions 17–21), sliding chapter map, growing
chapters, landscape black-bar layout, richer sound**

- 📚 **Chapters now GROW by 1 mission each** (user rule): Chapter 1 =
  10 missions (1–10), **Chapter 2 = 11 missions (11–21)**,
  Chapter 3 will be 12 (22–33), Chapter 4 = 13 (34–46), and so on
  (chapter N has 9+N missions). This replaces the old
  "10 missions per chapter" rule everywhere — HUD label, theme
  selection, map grouping and the win screen all use the new ranges.
- 🚪 **Five new missions complete Chapter 2** (all cave theme, same
  spike blocks/mechanics, harder combinations each time):
  - **17 "The Long Floor"** — five trap chains, 15 px plates, key on
    a platform over the middle Stone trap, falling block late.
  - **18 "Safe Is a Lie"** — SAFE hole-less look-alikes are the only
    rest spots (read the holes), key above the safe block, hidden
    spikes before the door.
  - **19 "Bridge of Teeth"** — moving-platform ride over a trap sea
    to a high key platform, crumbling rest steps, two falling blocks.
  - **20 "The Door Is Guarded"** — the door runs away over trap
    floors; key over a trap, hidden spikes guard its new spot.
  - **21 "Crown of Spikes"** — Chapter 2 exam: five traps, 15 px
    plates, one safe look-alike, key over the Stone trap, a mover
    over the final trap floor, hidden spikes before the door.
  - Every jump physics-checked (rise ≤120, gap ≤130) and
    spawn→key→door graph-verified. Winning Mission 21 shows
    "Chapter 2 complete! Chapter 3 (12 missions) is coming…".
- 🗺️ **Level map SLIDES chapter-to-chapter** (user request): one
  chapter page at a time with a slide transition — prev/next arrow
  buttons, touch swipe (and mouse drag), page indicator dots, and a
  "CHAPTER 2 · Missions 11–21" title. The map opens on the chapter
  of your current/unlocked mission; locked missions still show as
  locked nodes on their chapter page.
- 📱 **Mobile landscape fixed properly** (user spec; buttons were
  still going missing on a real phone): rotating to landscape now
  gives a full-viewport grid — compact HUD row on **top** (options
  always visible), the game raised into the flexible middle (16:9,
  never overflowing), and the touch buttons in a solid **black bar
  at the bottom** (52 px targets, safe-area padding). Same layout in
  fullscreen. The touch controls also moved out of the stage element
  (being inside it let them be clipped/pushed off-screen). Portrait
  layout unchanged.
- 🔊 **Sound improved**: richer layered WebAudio effects (oscillators
  + filtered noise through a master gain + compressor + a quiet echo
  room — nothing clips or sounds harsh): distinct jump, **land**,
  death, key pickup + door **unlock**, level win vs final **win
  fanfare**, trap **warning ticks**, trap pop, crumble, door-shift
  whoosh, UI click and character/hat **equip** sounds. Still no
  music track and no audio files; the mute toggle still works and
  persists.
- 🎩 **Hat unlock mapping with 21 missions:** Hats 1–10 unchanged.
  **Hat 11 (Dragon Crown)** now unlocks when **all 21 missions** are
  completed; **Hat 12** still needs a full completion under 30
  deaths. **Old saves are safe:** a 16-mission completion re-opens
  in-progress at Mission 17 keeping deaths/character/best finish —
  an unlocked hat is never revoked.
- Version `1.9.0`: `GAME_VERSION`, VERSION file, badges, asset
  queries (`game.js?v=1.9.0`, `style.css?v=1.9.0`); the Worker still
  serves everything `no-cache`.

## v1.8.0 — 2026-12-07
**Chapter 2 continues — Missions 14–16 (harder trap chains)**

- 🚪 **Mission 14 "No Rest"** — long Dirt + Metal spike-block chains
  (130–140 px each) with only 20 px safe plates between them. The key
  sits over a trap floor, so you grab it on the move, and the door
  approach crosses one last Metal trap.
- 🚪 **Mission 15 "Crown Bridge"** — Wood and Stone trap floors with a
  SAFE hole-less look-alike block between them (no holes = safe, as
  before), the key on a platform reached by jumping off the safe
  block, a moving platform over a long Metal trap floor, and a
  falling spike-block on the home stretch.
- 🚪 **Mission 16 "Iron Crown"** — the hardest mission yet: Wood /
  Stone / Metal chains with only 15 px safe plates, the final two
  traps back-to-back with no plate at all, the key on a platform over
  the Metal trap, and a hidden-spikes ambush in front of the door.
  Still fair — trap warnings/peeks work exactly as in v1.7.0 and
  every jump was checked against the game's physics.
- 🕳️ All three missions use the Chapter 2 underground-cave background;
  Chapter 1 is unchanged. No new mechanics — the same spike blocks,
  moving platforms, falling blocks and safe look-alikes, combined
  with tighter timing (each chapter and level keeps getting harder).
- 🧭 **Level map** now fits 16 missions: a fourth node row under the
  CHAPTER 2 heading (map slightly taller). HUD reads e.g.
  "Chapter 2 · Mission 14". The win screen still notes
  "Chapter 2 continues in the next update…" (Missions 17–20 later).
- 🎩 **Hat unlock mapping with 16 missions:** Hats 1–10 unchanged.
  **Hat 11 (Dragon Crown)** now unlocks when **all 16 missions** are
  completed; **Hat 12 (Legendary Halo Crown)** still needs a full
  completion with under 30 total deaths.
- 💾 **Old saves are safe:** a save that completed the 13-mission game
  re-opens as in-progress at Mission 14, keeping deaths, character
  and best finish — and **an unlocked hat is never revoked** (Hat
  11/12 already earned stay earned).
- Version `1.8.0`: `GAME_VERSION`, VERSION file, badges, asset queries
  (`game.js?v=1.8.0`, `style.css?v=1.8.0`); the Worker still serves
  everything `no-cache`.

## v1.7.0 — 2026-12-06
**Chapter 2 opens — spike blocks, 3 new missions, cave background**

- 🗺️ **Chapter structure (new):** the game is organized in chapters of
  10 missions. Chapter 1 = Missions 1–10 (unchanged). This release opens
  **Chapter 2** with Missions 11–13 (Chapter 2 will grow to Missions
  11–20 in later updates; more chapters are planned after that).
- ⚠️ **New trap — spike blocks** (the user's approved V1 designs: Dirt /
  Metal / Wood / Stone floor blocks with small holes on top and white
  stepped spikes, drawn in the game's SVG style):
  - Stand on one for ~0.35 s → **WARNING** ~0.3 s (spike tips peek ~4 px
    from the holes, block shakes) → **POPPED** ~0.85 s (spikes fully
    out; touching them kills, like static spikes) → retract + 0.5 s
    cooldown → idle.
  - Fair by design: stepping off during WARNING cancels the trap.
    Spikes only kill once mostly out (≥60%) — hidden spikes never kill.
    Trap blocks stay solid in every state.
- 🚪 **Mission 11 "Watch Your Step"** — Dirt spike-block floor sections
  teaching the mechanic, safe rest platforms between them, key in the
  open: pure timing.
- 🚪 **Mission 12 "Iron Floor"** — four Metal spike blocks in a row:
  each starts its pop cycle as you cross it, so running the floor makes
  a chasing wave of spikes; safe 15 px plates between blocks, two rest
  platforms (one holds the key), a falling block on the home stretch.
- 🚪 **Mission 13 "The Spiked Crown"** — Wood and Stone spike blocks
  mixed with SAFE look-alike blocks (same design, **no holes** — the
  subtle tell), a hidden-spikes ambush, and a moving platform over the
  last trap floor.
- 🕳️ **Chapter 2 background — underground cave:** deep indigo→plum sky,
  dark stalactites, cave-pillar silhouettes, small glowing purple
  crystals; Chapter 2 platforms turn dark plum-brown but keep the
  orange top edge. Chapter 1 keeps its day look exactly. Player, key,
  door, spikes and trap blocks keep their colours in both chapters —
  only the backdrop and platform colours change.
- 🧭 **Chapter framing in the UI:** HUD reads "Chapter 2 · Mission 11"
  (Chapter 1 likewise on Missions 1–10); the level map groups nodes
  under CHAPTER 1 / CHAPTER 2 headings (map is a bit taller to fit);
  the win screen notes "Chapter 2 continues in the next update…".
- 🎩 **Hat unlock mapping with 13 missions:** Hats 1–10 still unlock by
  completing Missions 1–10. **Hat 11 (Dragon Crown)** now unlocks when
  **all 13 missions** are completed; **Hat 12 (Legendary Halo Crown)**
  still needs a full completion with under 30 total deaths.
- 💾 **Old saves (v1.6.0 and earlier) are safe:** a save that completed
  the old 10-mission game re-opens as in-progress at Mission 11,
  keeping deaths, characters and best finish — and **an unlocked hat is
  never revoked**: anyone who already earned Hat 11 or 12 keeps them
  (a persistent "finished the game before" flag now backs Hat 11).
- Version `1.7.0`: `GAME_VERSION`, VERSION file, badges, asset queries
  (`game.js?v=1.7.0`, `style.css?v=1.7.0`); the Worker still serves
  everything `no-cache`.

## v1.6.0 — 2026-12-06
**Movement V2 — side-view animated characters (user-approved designs)**

- 🏃 **Side-view movement sprites in-game** — both pixel characters now
  animate in side profile (facing the way they move), using the user's
  approved Movement V2 designs from `character-design/pixel/movement-v2-side/`:
  - **Idle** when standing on the ground.
  - **4-frame run cycle** (run1 → run2 → run3 → run4, ~110 ms per frame)
    that advances only while actually moving horizontally, with a subtle
    1–2 px body bob. Legs bend at the knee; arms swing.
  - **Jump pose** while rising, **fall pose** while falling.
  - Facing flips horizontally when moving left; the last facing is kept
    when idle (same render flip as before).
- 📏 **Fixed character height (user rule)** — a skin must never make the
  character taller or shorter: every character + pose + hat combination
  is normalized to exactly the same total sprite height (the 38 px hitbox
  height), bottom-aligned. Tall hats (Wizard, Halo Crown) scale to fit
  INSIDE that total — a hat replaces the built-in hat within the height,
  it never adds on top. Shorty and Tall render at identical total height.
- 🏃 **Movement animation is NEW in this version** — v1.5.x showed a
  static front-view pose in-game; the run cycle / jump / fall animation
  did not exist before v1.6.0.
- 🎩 **Hats still layer on top** — the sprite is stored as body-below-the-hat
  + a separate hat layer, so an equipped store hat replaces the side-view
  sprite's built-in hat rows and sits on its head (slight per-character
  centering). "Default" keeps each sprite's own built-in hat. The menu and
  Hats Store cards still preview the front-view characters from v1.5.0 —
  unchanged.
- 📱 **Mobile fixes (user-reported from a phone screenshot)** —
  (1) In **landscape** the on-screen buttons could fall below the fold and
  look gone: touch controls now also trigger on `(any-pointer:coarse)` and
  via a JS touch-detection fallback class, and a landscape/short-screen
  layout (≤520 px tall) shrinks the HUD, hides the footer and re-budgets
  the stage height so HUD + stage + touch buttons all fit in 100dvh.
  (2) In **fullscreen** the HUD options vanished because only the stage
  went fullscreen: fullscreen now covers the whole page and a flex layout
  keeps the HUD on top, the stage in the middle and the touch controls at
  the bottom — all visible and usable at the same time.
- 🎮 **Skins only, as always** — hitbox (28×38), physics, levels, unlock
  rules and the save format are untouched; v1.5.x saves load as before.
- 🏷️ Version bumped everywhere (GAME_VERSION, VERSION, badges) and the
  asset queries moved to `game.js?v=1.6.0` / `style.css?v=1.6.0` per the
  v1.5.1 cache fix; the Worker bundle was regenerated (no-cache for all).

## v1.5.1 — 2026-12-06
**Fix: returning players saw a mixed old/new game (user screenshot)**

- 🐛 **Bug** — v1.5.0's new `index.html` loaded, but browsers that had
  played v1.4.0 kept the OLD `game.js` from cache (it was served with
  `max-age=3600`): the version badges still showed v1.4.0 and the
  character-select cards (rendered by the new JS) never appeared.
- 🔧 **Fix** — `game.js` / `style.css` are now requested with a version
  query (`game.js?v=1.5.1`, `style.css?v=1.5.1`) so every release
  fetches fresh files, and the Worker now serves JS/CSS with
  `no-cache` (revalidate) instead of a 1-hour cache. Future version
  bumps only need the query number updated with `GAME_VERSION`.
- No gameplay, character or hat changes from v1.5.0.

## v1.5.0 — 2026-12-06
**Characters + Hats Store — 2 pixel characters, 12 level hats (user designs)**

- 🧍 **2 launch characters, selectable** — the user's approved single-colour
  black **pixel** designs, identity by silhouette shape only, drawn as SVG
  rects (no image files, still sharp at any zoom, per the v1.4.0 rule):
  1. **Shorty** — wavy hat, wide boxy body, one thin leg + one chunky boot.
  2. **Tall** — wide flat hat, narrow boxy body, very long thin legs.
  Pick yours on the main menu (or inside the Store); the choice renders
  in-game and is saved in the browser save. The sprite is layered
  (body-without-hat + hat layer), so hats swap the hat silhouette only.
- 🎩 **Hats Store** (menu + win screen) — 12 level hats, each shown on your
  selected character with its level label and state (🔒 locked with the
  unlock condition, tap-to-equip when unlocked, ✓ equipped). A "Default
  Hat" card always restores the character's own built-in hat.
  L1 Flat Cap · L2 Beanie · L3 Cowboy · L4 Bowler · L5 Pirate · L6 Wizard ·
  L7 Viking · L8 Knight · L9 Samurai · L10 Crown · L11 Dragon Crown ·
  L12 Legendary Halo Crown.
- 🔓 **Unlock mapping** (the game has 10 missions): **Hat N (1–10) unlocks
  when mission N is completed**; **Hat 11** unlocks when **all 10 missions**
  are completed; **Hat 12** unlocks when the game is **completed with under
  30 total deaths** (your best completion is remembered). Every unlock pops
  a toast message on level completion.
- 🏴‍☠️ **Reward rule** (user's standing rule): finishing the **first 5
  missions with fewer than 30 total deaths** shows the reward message
  *"You earned the Level 5 Pirate Hat!"* — mission 5 unlocks that hat in
  the normal mapping, the message celebrates earning it *cleanly*.
- 💾 Save extended (`char`, `hat`, `bestWinDeaths`); older v1.x saves load
  safely with defaults (Shorty, default hat). Equipped hat + character
  persist across sessions. Starting a New Game resets progress/hats as
  before (your best-finish record is kept).
- 🎮 **Skins only** — physics, hitbox (28×38), levels and gameplay are
  identical to v1.4.0; the new sprite flips with your facing direction.
  Responsive layout, save/resume, pause and the level map are unchanged.

## v1.4.0 — 2026-12-06
**Full SVG rebuild — no pixels at any zoom, faster loading (user request)**

- 🔍 **100% vector rendering** — the canvas is gone. The entire game
  (background, hills, platforms, spikes, door, lock, key, character,
  particles) is now drawn as native SVG shapes. Zoom to any size, on any
  screen: edges stay perfectly sharp forever — there are no pixels to show.
  The 🔑/🔒 emojis were replaced with hand-drawn vector key, padlock and
  star so even the details are resolution-independent.
- ⚡ **Fast loading** — no image files at all; the whole game is ~30 KB of
  text (HTML+CSS+JS). CSS/JS are preload-hinted and served with cache
  headers; rendering uses `requestAnimationFrame` with fixed-step 60 Hz
  physics and cheap transform updates, so it stays smooth on 60/90/120 Hz
  screens and weak phones alike.
- Gameplay, levels, save/resume, pause and the level map are unchanged
  from v1.3.0.

## v1.3.0 — 2026-12-06
**Responsive + save/resume + play/pause + level map (user requests)**

- 📱 **Fully responsive** — one build for Android phones, iPhones, iPads,
  MacBooks and PCs:
  - Canvas scales to any screen (16:9 stage also caps by viewport height so
    nothing is pushed off-screen), fluid HUD/buttons with `clamp()` sizing.
  - High-DPI/Retina sharpening (canvas backing store scales with
    devicePixelRatio, up to 2×).
  - Touch controls on all coarse-pointer devices, safe-area insets for
    notched phones, small-phone layout (compact HUD, smaller map nodes),
    tablet layout, fullscreen button (⛶) in the HUD.
- 💾 **Browser save / resume** — progress auto-saves to `localStorage`
  (current level, unlocked levels, deaths, sound setting) on every level
  change, death, pause, tab-hide and page close. Close the game mid-mission
  and reopen it: the menu shows **CONTINUE — LEVEL n**. Auto-pauses when the
  tab/app is hidden.
- ⏯️ **Play / Pause** — pause button in the HUD (and P / Esc keys) opens a
  pause screen: Resume, Restart Level, Level Map, Main Menu.
- 🗺️ **Level map** — a winding-path mission map (like the reference
  screenshots) with numbered nodes: green = completed, orange pulsing =
  current, 🔒 = locked. Any unlocked mission can be replayed straight from
  the map. Reachable from the menu, the HUD (🗺️) and the pause screen.
- No level or physics changes.

## v1.2.1 — 2026-12-06
**Version must be visible in the game itself (user request)**

- 🏷️ Version badge now shows in **three** places, all driven by the single
  `GAME_VERSION` constant in game.js (they can never disagree):
  1. Top HUD bar — orange badge next to "TUNE DOOR GAME", visible during play.
  2. Menu screen — "Version v1.2.1" pill under the Play button.
  3. Page footer (as added in v1.1.0).
- No gameplay changes.
- ⚠️ Ops note discovered with this release: the live Worker was deployed
  once with **Wrangler** (2026-12-06 13:49 UTC), so GitHub pushes do NOT
  auto-deploy. Each version must be published with `wrangler deploy`
  (or by connecting Workers Builds Git integration in the dashboard).

## v1.2.0 — 2026-12-06
**Domain change: tune.malsanka.com → games.malsanka.com**

- 🌐 The game's home is now **games.malsanka.com** (user's choice — a
  "games" subdomain can host more games later, not just this one).
  - `games.malsanka.com` attached to the `tune-door-game` Worker in
    Cloudflare (custom domain, enabled, SSL cert issued).
  - The old `tune.malsanka.com` Worker domain was removed.
  - Updated everywhere in the code: page footer, meta description,
    `CNAME` file, README.
- No gameplay changes. (Repo and Worker names stay `Tune_Door_Game` /
  `tune-door-game` — those are internal names, not the public address.)
- Note: both domains go live only when the malsanka.com zone finishes
  activating (nameserver change made by the user on 2026-12-06).

## v1.1.0 — 2026-12-06
**Bug fix + versioning system**

- 🐛 **FIXED — Level 6 "Key? What Key?" was impossible to finish.**
  The key platform (y=210) could not be reached from anywhere: the jump
  physics allow ~124px rise / ~136px distance, but the platform needed a
  ~160px gap jump from the spawn platform and a ~280px rise from the ground.
  The key (and therefore the locked door) was unreachable.
  - Key platform lowered: y 210 → 250, key moved to match.
  - Added a step platform at [250, 340] so the key platform is a fair
    90px-rise / 40px-gap jump.
  - Added a return staircase on the left ([40, 400] and [150, 330]) so a
    player who falls to the ground can climb back up and retry for the key
    instead of being soft-locked into restarting.
  - Verified every jump on the new route is within physics limits (≤90px rise).
- 🏷️ Added the versioning system itself: `VERSION` file, this `CHANGELOG.md`,
  an in-game version label (page footer, driven by `GAME_VERSION` in game.js),
  and one Git branch per version for downgrades.

## v1.0.0 — 2026-12-06
**First release**

- 10 troll levels: hidden spikes, crumbling floors, falling spike-blocks,
  moving platforms, key + locked door levels, and a door that runs away
  (Levels 5, 9, 10).
- Player character with horns, coyote-time jumping, particle death effect,
  death counter, level names.
- Keyboard controls (arrows / A D / W / Space, R restart) + mobile touch buttons.
- WebAudio sound effects (jump, death, key, door, trap) — no audio files.
- Menu and win screens; Cloudflare Worker deployment at
  tune-door-game.charitha13896000.workers.dev, custom domain tune.malsanka.com.
- ⚠️ Known issue (fixed in v1.1.0): Level 6 key platform unreachable.
