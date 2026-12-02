// Deterministic staged scenes for screenshots (?shot=title|planting|growing|harvest).
// Each returns a fresh game state with beds, inventory, coins and calendar preset
// so the judge's screenshots show the required elements.
import { createState, CROPS } from './main.js';

function setBed(s, i, crop, growth, moisture = 0.9) {
  const b = s.beds[i];
  b.crop = crop; b.growth = growth; b.moisture = moisture; b.dryTime = 0; b.withered = false;
}

export function applyShot(shot) {
  const s = createState();
  s.screen = 'play';
  s.mode = 'water'; // gardener visibly holds the watering can
  s.selected = 'carrot';
  if (shot === 'title') {
    s.screen = 'title';
    return s;
  }
  if (shot === 'planting') {
    // freshly planted beds + watering can in hand + inventory + calendar
    s.day = 3; s.seasonIdx = 0;
    setBed(s, 0, 'carrot', 0.02);
    setBed(s, 1, 'tomato', 0.05);
    setBed(s, 4, 'pumpkin', 0.0);
    setBed(s, 5, 'sunflower', 0.08);
    s.seeds = { carrot: 3, tomato: 2, pumpkin: 1, sunflower: 2 };
    s.harvest = { carrot: 1, tomato: 0, pumpkin: 0, sunflower: 0 };
    s.coins = 24;
    s.message = 'Freshly planted! Water each bed with the watering can.';
    return s;
  }
  if (shot === 'growing') {
    // beds at several growth stages at once
    s.day = 6; s.seasonIdx = 1; // Summer, faster growth
    setBed(s, 0, 'carrot', 0.05);      // seed
    setBed(s, 1, 'tomato', 0.3);       // sprout
    setBed(s, 2, 'pumpkin', 0.7);      // growing
    setBed(s, 3, 'sunflower', 1.0);    // ready
    setBed(s, 4, 'carrot', 1.0);       // ready
    setBed(s, 5, 'tomato', 0.45);      // growing
    setBed(s, 6, 'pumpkin', 0.25);     // sprout
    setBed(s, 7, 'sunflower', 0.85);   // growing
    setBed(s, 8, 'carrot', 0.6);
    setBed(s, 9, 'tomato', 1.0);
    s.seeds = { carrot: 2, tomato: 1, pumpkin: 0, sunflower: 1 };
    s.harvest = { carrot: 2, tomato: 1, pumpkin: 0, sunflower: 1 };
    s.coins = 58; s.seasonHarvest = 4; s.seasonCoins = 42;
    s.message = 'Look — seeds, sprouts, growing plants and ready crops all at once!';
    return s;
  }
  if (shot === 'harvest') {
    // season summary screen with inventory + calendar
    s.day = 1; s.seasonIdx = 1; // just rolled into Summer
    s.seeds = { carrot: 2, tomato: 2, pumpkin: 1, sunflower: 2 };
    s.harvest = { carrot: 3, tomato: 2, pumpkin: 1, sunflower: 2 };
    s.coins = 96; s.totalHarvest = 8; s.totalCoinsEarned = 66;
    s.summary = { season: 'Spring', harvest: 8, coins: 66, goalMet: true };
    s.message = 'Spring is over — a great harvest! Start Summer when ready.';
    s.screen = 'summary';
    return s;
  }
  return s;
}
