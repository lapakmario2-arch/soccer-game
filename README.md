# Sunset Strikers

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/lapakmario2-arch/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/lapakmario2-arch/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Sunset Strikers — a complete, original 5-a-side street soccer game that plays offline in a desktop browser from static files — no network requests, no libraries, no copied art, teams or sounds. Built for the make.fun bounty "Make the best soccer game".

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=gjebbyvc&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>

## The game

Ember FC (orange, you) against Azure FC (blue, AI) on a street pitch at golden
hour. A full 2-minute match with a scoreboard and a clock, kickoff after every
goal, and a full-time screen with the result.

- **Pitch, goals, teams, ball, scoreboard, clock** — all on screen, all the
  time, with a match that can end.
- **Controls** — WASD / arrow keys to move, Space to shoot, X to pass, Shift
  to sprint, mouse click to pass toward a point, P to pause, M to mute,
  Enter to kick off or play again. You control the highlighted player (marked
  YOU); control switches automatically to the teammate nearest the ball.
- **AI** — teammates make support runs, opponents press and shoot, and both
  goalkeepers track the ball, rush loose balls and dive at shots. Two
  difficulties: Amateur and Pro, picked on the title screen.
- **Juice** — goal confetti and crowd bounce, screen shake, grass kick-ups,
  ball trails, and synthesized WebAudio sounds (kick, whistle, goal cheer).
  No audio files are shipped.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser (ES modules need
`http:` or `file:` with module support; the server above is the reliable way).

## Screenshots

The game stages deterministic scenes for screenshots with `?shot=`:

- `?shot=start` — title screen
- `?shot=play` — mid-match attack, 1–0, 1:23 on the clock
- `?shot=goal` — goal celebration, 2–1
- `?shot=end` — full time, 3–2

`shots.json` lists the four shipped screenshots. They are real renders of the
game's own code in a browser, never edited or composited.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`,
copied unchanged from the kit).

## License

MIT — see `LICENSE`.
