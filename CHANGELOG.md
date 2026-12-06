# Changelog — Tune Door Game

Every update is versioned here in detail, newest first.
Each version is also kept as a Git branch (`vX.Y.Z`) so the game can be
**downgraded at any time**: redeploy any version branch in Cloudflare
(Workers → tune-door-game → Settings → Build → branch), or ask Muse to
restore that branch's files onto `main`.

Versioning: MAJOR = big rework, MINOR = new levels/features/fixes, PATCH = tiny tweaks.

---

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
