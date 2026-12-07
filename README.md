# 🚪 Tune Door Game

An original browser troll-platformer inspired by the rage-door genre (like Level Devil):
reach the door — but the floor crumbles, spikes hide, ceilings fall, and the door runs away.

**Play:** https://games.malsanka.com

## Features
- 21 hand-built troll levels in chapters that grow by 1 mission each (Chapter 1 = 10 missions, sunny hills; Chapter 2 = 11 missions, underground cave; Chapter 3 will have 12): hidden spikes, crumbling floors, falling spike-blocks, moving platforms, pop-up spike blocks, locked doors + keys, a door that runs away
- Level map that slides chapter-to-chapter (arrows, swipe, dots) (v1.9.0)
- Mobile landscape layout: HUD on top, game in the middle, touch buttons in a black bar at the bottom (v1.9.0)
- Keyboard (← → / A D, ↑ / W / Space, R restart) and mobile touch controls
- Death counter, level names, layered WebAudio sound effects — no audio files needed
- 2 selectable pixel characters + a Hats Store with 12 level hats that unlock as you finish missions (v1.5.0)
- Animated side-view movement for both characters — idle, a 4-frame run cycle, jump and fall poses (v1.6.0)
- Pure HTML/CSS/JS — no build step, no dependencies

## Run locally
Open `index.html` in a browser, or:
```bash
python3 -m http.server 8080
# then visit http://localhost:8080
```

## Hosting on Cloudflare Pages (games.malsanka.com)
1. Push this repo to GitHub.
2. Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git** → select `Tune_Door_Game`.
3. Build settings: Framework preset **None**, Build command *(leave empty)*, Output directory `/`.
4. Deploy, then in the Pages project → **Custom domains** → add `games.malsanka.com`.
5. Cloudflare will create the DNS record automatically if the domain is on Cloudflare. Done — the game is live over HTTPS.

## Versions & downgrading
- Current version is in `VERSION` and shown in the game's footer.
- Every update is documented in detail in `CHANGELOG.md`.
- Every version is kept as a Git branch (`v1.0.0`, `v1.1.0`, …).
  To downgrade: redeploy that version's branch in Cloudflare, or restore
  its files onto `main`.

## License
Original code and art © Charitha (malsanka.com). Not affiliated with Level Devil or its creators.
