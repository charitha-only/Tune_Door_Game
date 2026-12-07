# Tune Door Game — Chapter Roadmap (user direction, 2026-12-06)

## Structure (user rule)
- The game is organized in **chapters with increasing sizes** (user rule, 2026-12-07): Chapter 1 = 10 levels, Chapter 2 = 11, Chapter 3 = 12, Chapter 4 = 13, +1 level per chapter (chapter N has 9+N levels).
- **Chapter 1 = Missions 1–10** (complete, shipped).
- **Chapter 2 = Missions 11–21** (11 levels) — Mission 11 opens Chapter 2 (v1.7.0 shipped 11–13, v1.8.0 shipped 14–16).
- **Chapter 3 = Missions 22–33** (12), **Chapter 4 = Missions 34–46** (13), and so on.
- **Level map slides chapter-to-chapter** (user, 2026-12-07): one chapter page at a time, swipe/arrows to slide between chapters.
- The user plans **~25 chapters** ahead (with growing chapter sizes that is ~475 levels eventually).
- **Difficulty rule:** every chapter is harder than the one before; every level inside a chapter is more advanced than the previous level.
- **Traps rule ("ugul"):** traps must keep increasing in number, variety and cleverness as chapters progress — later chapters combine earlier traps in harder ways.

## Chapter plan (each chapter introduces ONE new trap/mechanic, then mixes it with everything before)
1. **Basics** (done) — doors, fake doors, static spikes, moving platforms, fake floors.
2. **Spike Blocks** (complete, Missions 11–21) — trap floors with pop-up spikes (Dirt/Metal/Wood/Stone, V1 designs). 11 Watch Your Step · 12 Iron Floor · 13 The Spiked Crown · 14 No Rest · 15 Crown Bridge · 16 Iron Crown · 17 The Long Floor · 18 Safe Is a Lie · 19 Bridge of Teeth · 20 The Door Is Guarded · 21 Crown of Spikes (chapter exam). Background: UNDERGROUND CAVE theme (user asked for Chapter 2's background to change, 2026-12-06; approved the cave mock: indigo/plum gradient, stalactites, cave pillars, glowing purple crystals, dark platforms with orange top edge). Chapter 1 keeps the yellow/orange sky. Working principle: each new chapter gets its own background theme.
3. **Crumbling Blocks** (Missions 22–33, 12 missions, next) — blocks that crack and fall shortly after you stand on them; no standing still anywhere. Needs its own background theme.
4. **Fake Blocks & Fake Keys** — solid-looking blocks you fall through; keys that vanish/laugh when grabbed; the real key hidden behind troll clues.
5. **Spike Chase** — a wall of spikes that moves toward you; speed + trap floors combined.
6. **Switches & Timed Doors** — levers that open doors for a few seconds only; wrong lever = trap.
7. **Wind Zones** — wind pushes the player mid-jump; jumps must be timed with gusts.
8. **Ice Floors** — slippery momentum; stopping distance is the trap.
9. **Rising Lava** — the floor itself becomes a timer; vertical climbing levels.
10. **Darkness** — only a small circle around the player is visible; traps hidden until close.
11. **Conveyor Belts** — floors that carry you toward spikes unless you keep moving.
12. **Dart Traps** — wall shooters firing darts on a rhythm; safe spots between beats.
13. **Patrollers** — simple moving enemies; touching = death; their paths are the puzzle.
14. **Portals** — teleport doors, some honest, some trolling back to the start.
15. **Gravity Flips** — zones/pads that flip gravity; ceiling becomes the floor.
16. **Combo Temple** — Chapters 2–15 traps mixed, longer levels.
17. **No-Rest Marathon** — levels with zero safe standing spots.
18. **Mirror Tricks** — decoy doors/keys at scale; only tiny visual clues are honest.
19. **Saw Alley** — dense moving saws + crumbling + trap floors.
20. **The Gauntlet I** — boss-length level combining the hardest timing traps.
21. **Invisible Steps** — platforms visible only briefly / when moving.
22. **Reverse Controls Curse** — short cursed sections (clearly signalled, kept fair and short).
23. **Everything Rising** — lava + chase wall + crumbling combined climbs.
24. **The Gauntlet II** — two boss-length levels' worth of combined traps in one chapter.
25. **Final Chapter — The Last Door** — every trap in the game, final troll door, true ending.

## Difficulty guidelines per chapter
- Early levels of a chapter teach the new trap safely; mid levels mix it with older traps; the last level of a chapter is its exam (hardest of the chapter, still fair and completable).
- Every level must stay physically completable with the game's jump physics (verified against max jump rise/distance, like the v1.1.0 Level 6 fix) — hard but never impossible, no soft-locks.
- Fairness: every new trap shows a warning or a clue before it can kill the first time (peek/shake/crack/glow), trolling comes from combinations and timing, not from invisible instant death.

## Status
- Chapter 2 COMPLETE in v1.9.0 (Missions 11–21): 11–13 in v1.7.0, 14–16 in v1.8.0, 17–21 in v1.9.0 (17 The Long Floor · 18 Safe Is a Lie · 19 Bridge of Teeth · 20 The Door Is Guarded · 21 Crown of Spikes). v1.9.0 also: sliding chapter map, growing chapter sizes, landscape black-bar layout, richer sound. Next: Chapter 3 (Missions 22–33, crumbling blocks + new background theme).
