# 🌱 Sprout Valley — Best Gardening Game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![make.fun · rank](https://make.fun/badge/best-gardening-game-20261201-2200/ccczb66/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![make.fun · reward](https://make.fun/badge/best-gardening-game-20261201-2200/ccczb66/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A cosy 2D canvas gardening game. Plant seeds in 12 garden beds, water them with
your watering can, watch crops grow through seed → sprout → growing → ready,
harvest them into your basket, and sell the harvest for coins to buy more seeds.
Four seasons change how fast everything grows — and a thirsty crop left dry too
long withers away. Meet each season's harvest + coins goal to keep your valley blooming.

## How to run

```bash
node serve.ts
```

Then open http://localhost:8080 in a browser. Static files only — no network
requests at runtime, no external libraries.

## How to play

- **Plant:** pick a seed (click a seed card or press `1`–`4`), then click an empty bed.
- **Water:** press `W` (or the Water button) and click a bed. Your gardener holds
  the watering can. Crops only grow while their soil is moist.
- **Harvest:** press `H` (or the Harvest button) and click a glowing READY crop.
- **Sell:** press `S` or the Sell button to sell everything in your harvest basket.
- **Shop:** click a `+` button in the shop row to buy one more seed of that crop.
- **Seasons:** each season lasts 10 days; when it ends you get a season summary.
  Spring ×1.0, Summer ×1.3, Autumn ×0.8, Winter ×0.5 growth speed.

### Crops

| Crop | Grow time | Sell price | Seed cost |
|------|-----------|------------|-----------|
| 🥕 Carrot | 10 s | 6 coins | 2 |
| 🍅 Tomato | 16 s | 12 coins | 4 |
| 🌻 Sunflower | 14 s | 15 coins | 5 |
| 🎃 Pumpkin | 24 s | 25 coins | 8 |

## Screenshots

![Title screen](screenshots/1-title.jpg)
![Planting](screenshots/2-planting.jpg)
![Growing](screenshots/3-growing.jpg)
![Harvest summary](screenshots/4-harvest.jpg)

## Self-test

Open `?selftest=1` in the browser — it runs the real game logic headlessly
(plant, water, grow, wither, harvest, sell, buy, season advance) and reports
PASS/FAIL in the page and in `document.title`.
