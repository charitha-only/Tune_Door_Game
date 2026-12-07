# 🚪 Tune Door Game

An original browser troll-platformer inspired by the rage-door genre (like Level Devil):
reach the door — but the floor crumbles, spikes hide, ceilings fall, and the door runs away.

**Play:** https://games.malsanka.com

## Features
- 16 hand-built troll levels in chapters of 10 (Chapter 1 = Missions 1–10, sunny hills; Chapter 2 = Missions 11–16 so far, underground cave): hidden spikes, crumbling floors, falling spike-blocks, moving platforms, pop-up spike blocks, locked doors + keys, a door that runs away
- Keyboard (← → / A D, ↑ / W / Space, R restart) and mobile touch controls
- Death counter, level names, tiny WebAudio sound effects — no audio files needed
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
