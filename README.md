# ember-archive-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/canikmega/ember-archive-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/canikmega/ember-archive-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Ember Archive** is an original roguelike deckbuilder that runs offline in a desktop browser from static files. You are the Archivist of a burning library: climb 15 branching rooms, beat The Charred Librarian, and end the run — or let the fire take the Archive.

## The signature mechanic: Kindle / Lantern Burst

Cards marked 🔥 **Kindle** embers into the Lantern. At 5 embers the Lantern arms a **Burst**: your next attack deals double damage and the Lantern empties. Kindle cards, relics (Coal Pocket, Candle Stub, Inkwell, Brass Lantern) and powers (Burning Marginalia, Ember Heart, Ashen Pact) all bend the same meter, so every deck plans around when to fill it and when to fire it.

## What is in the game

- **48 cards** — 18 attacks, 20 skills, 10 powers — all upgradeable at rest rooms, drawn from a seeded deck with reshuffle.
- **12 enemies** in 3 tiers plus 2 elites and the boss, each with a visible intent cycle (attack, multi-attack, block, buff, debuff) shown before it acts, plus Weak, Vulnerable, Strength and Thorns status effects.
- **12 relics** with passive rules that stack with powers (extra energy, starting block, Kindle amps, a lower Lantern threshold, healing after combat).
- **A 15-room branching map** (battle, elite, rest, treasure) plus the boss room that ends the run, with gold, card-choice rewards, elite relic drops and rest-room heal/upgrade choices.
- **Complete runs**: victory and defeat endings with run statistics, seeded runs (`?seed=`), deterministic screenshot scenes (`?shot=cover|map|reward|boss`), keyboard (1–9, E, H, Enter) and mouse play, and synthesised WebAudio sound with no audio files.

## Run it

```sh
node serve.ts
# open http://localhost:8080 in a desktop browser
```

No build step, no network requests: every file the game loads is under `game/`. The hand-in program is `main.ts` (Node 22, standard library only); it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the kit's vendored library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
