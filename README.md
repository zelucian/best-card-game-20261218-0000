[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/zelucian/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/zelucian/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# 🏮 Emberlantern Duels

**Card duels of the night market.** Five lantern-keepers rule the stalls from
Dawn Row to Harbor Row. Out-duel them one by one, draft a reward card after
every victory, and take the master lantern from the Lantern Sovereign.

A complete, original card game: **32 cards · 5 rival keepers · 4 suits ·
3 duelling rows · 8 abilities**, a growing campaign deck, telegraphed rival
intent, suit-pair synergy, a battle log, procedural WebAudio sound, and full
keyboard + mouse play. No external assets — the night market is pure CSS.

## How to play

- Each duel, you and the rival guard a life total (you start at ♥ 26) across
  three rows: **Dawn Row, Market Row, Harbor Row**.
- Lantern energy grows each round (1, 2, … up to 6). Click a card in your
  hand (or press **1–5**), then click a glowing empty row (or **Q / W / E**).
  The lantern in the corner is the cost, ⚔ is attack, ⛨ is guard/health.
- **End turn** (Space): the rival plays — the **Intent** panel telegraphs
  their next card and row — then every row clashes. Opposing cards damage
  each other simultaneously; an unopposed card hits the rival keeper.
- Stand **2 cards of one suit** to light its pair bonus: ◆ Ember +1 attack,
  ● Tide +2 guard, ▲ Leaf mends 1 each clash, ■ Stone takes 1 less damage.
- Abilities: Strike, Guard, Draw, Mend, Spark, Echo, Thorns, Lantern, Drain.
- Win a duel → earn coins and a crown, draft **1 of 3** reward cards into
  your deck, face the next keeper. Lose → retry the same keeper with your
  drafted deck, or restart the campaign. Beat all five to become Champion.
- Keys: **1–5** card · **Q W E** row · **Space** end turn · **H** help ·
  **M** mute · **Esc** pause.

## Run it

Static files, no build step, no network. Open `game/index.html` in a desktop
browser, or serve the folder:

```sh
python3 -m http.server --directory game 8000
# then visit http://localhost:8000
```

Deterministic screenshot staging: `game/index.html?shot=cover|battle|reward|final&seed=7`.

## Structure

- `game/index.html` — page shell
- `game/src/data.js` — 32 cards, 4 suits, 5 rivals, starter deck
- `game/src/engine.js` — seeded rules engine + heuristic rival AI (Node-testable)
- `game/src/render.js` — every screen: title, battle, reward, defeat, champion
- `game/src/audio.js` — procedural WebAudio (paper, bells, sparks)
- `game/src/main.js` — input, screen flow, shot staging
- `main.ts` — copies `game/` + `screenshots/` to the output dir and writes `dossier.json`

Built for the make.fun bounty:
https://make.fun/bounty/best-card-game-20261218-0000
