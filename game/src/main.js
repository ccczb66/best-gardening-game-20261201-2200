// Sprout Valley — original 2D canvas gardening game.
// Pure game logic (createState, plant, water, tick, harvest, sell, buy, season)
// is kept separate from rendering so ?selftest=1 can exercise it headlessly.
import { applyShot } from './shots.js';

export const CROPS = {
  carrot:    { name: 'Carrot',    color: '#ff7f2a', leaf: '#3fae4a', grow: 10, water: 1, price: 6,  seedCost: 2,  emoji: '🥕' },
  tomato:    { name: 'Tomato',    color: '#e33e2b', leaf: '#2f9e44', grow: 16, water: 2, price: 12, seedCost: 4,  emoji: '🍅' },
  pumpkin:   { name: 'Pumpkin',   color: '#ff8c1a', leaf: '#2f9e44', grow: 24, water: 3, price: 25, seedCost: 8,  emoji: '🎃' },
  sunflower: { name: 'Sunflower', color: '#ffd21f', leaf: '#3fae4a', grow: 14, water: 2, price: 15, seedCost: 5,  emoji: '🌻' },
};
export const CROP_KEYS = Object.keys(CROPS);
export const SEASONS = [
  { name: 'Spring', color: '#7ed957', speed: 1.0, sky: '#bfe8ff' },
  { name: 'Summer', color: '#ffb703', speed: 1.3, sky: '#ffe08a' },
  { name: 'Autumn', color: '#e07b39', speed: 0.8, sky: '#ffd9a8' },
  { name: 'Winter', color: '#7fb3d5', speed: 0.5, sky: '#dfeef7' },
];
export const DAYS_PER_SEASON = 10;
export const DAY_SECONDS = 24;

export function createState() {
  const beds = [];
  for (let i = 0; i < 12; i++) beds.push({ crop: null, growth: 0, moisture: 0, dryTime: 0, withered: false });
  return {
    screen: 'title', // title | play | summary
    coins: 30,
    day: 1, seasonIdx: 0, dayTimer: 0,
    beds,
    seeds: { carrot: 4, tomato: 3, pumpkin: 2, sunflower: 3 },
    harvest: { carrot: 0, tomato: 0, pumpkin: 0, sunflower: 0 },
    selected: 'carrot',
    mode: 'plant', // plant | water | harvest
    seasonHarvest: 0, seasonCoins: 0, totalHarvest: 0, totalCoinsEarned: 0,
    message: 'Welcome to Sprout Valley! Pick a seed, click a bed to plant.',
    summary: null,
    mouse: { x: 0, y: 0 },
  };
}

export function seasonOf(s) { return SEASONS[s.seasonIdx]; }
export function stageOf(bed) {
  if (!bed.crop) return -1;
  if (bed.withered) return 4;
  if (bed.growth >= 1) return 3;
  if (bed.growth >= 0.55) return 2;
  if (bed.growth >= 0.18) return 1;
  return 0;
}
export function stageName(st) { return ['Seed', 'Sprout', 'Growing', 'Ready!', 'Withered'][st] || 'Empty'; }

export function plant(s, i) {
  const bed = s.beds[i];
  if (!bed || bed.crop) return false;
  if (s.seeds[s.selected] <= 0) { s.message = `No ${CROPS[s.selected].name} seeds left — buy more in the shop!`; return false; }
  s.seeds[s.selected]--;
  bed.crop = s.selected; bed.growth = 0; bed.moisture = 0.6; bed.dryTime = 0; bed.withered = false;
  s.message = `Planted ${CROPS[s.selected].name}. Water it to help it grow!`;
  return true;
}
export function water(s, i) {
  const bed = s.beds[i];
  if (!bed || !bed.crop || bed.withered) return false;
  bed.moisture = 1; bed.dryTime = 0;
  s.message = `Watered the ${CROPS[bed.crop].name}.`;
  return true;
}
export function harvestBed(s, i) {
  const bed = s.beds[i];
  if (!bed || !bed.crop) return false;
  if (bed.withered) { bed.crop = null; bed.growth = 0; bed.moisture = 0; bed.withered = false; s.message = 'Cleared a withered plant.'; return true; }
  if (bed.growth < 1) { s.message = 'Not ready yet — wait for it to finish growing.'; return false; }
  s.harvest[bed.crop]++; s.seasonHarvest++; s.totalHarvest++;
  s.message = `Harvested a ${CROPS[bed.crop].name}! Sell it in the shop.`;
  bed.crop = null; bed.growth = 0; bed.moisture = 0; bed.dryTime = 0;
  return true;
}
export function sellAll(s) {
  let earned = 0, n = 0;
  for (const k of CROP_KEYS) { earned += s.harvest[k] * CROPS[k].price; n += s.harvest[k]; s.harvest[k] = 0; }
  if (n === 0) { s.message = 'Nothing to sell yet — harvest some crops first!'; return 0; }
  s.coins += earned; s.seasonCoins += earned; s.totalCoinsEarned += earned;
  s.message = `Sold ${n} crops for ${earned} coins!`;
  return earned;
}
export function buySeed(s, key) {
  const c = CROPS[key];
  if (s.coins < c.seedCost) { s.message = `Need ${c.seedCost} coins for ${c.name} seeds.`; return false; }
  s.coins -= c.seedCost; s.seeds[key]++;
  s.message = `Bought 1 ${c.name} seed for ${c.seedCost} coins.`;
  return true;
}
export function seasonGoal(s) { return { harvest: 8, coins: 120 }; }

export function tick(s, dt) {
  if (s.screen !== 'play') return;
  const speed = seasonOf(s).speed;
  for (const bed of s.beds) {
    if (!bed.crop || bed.withered) continue;
    bed.moisture = Math.max(0, bed.moisture - dt * 0.03);
    if (bed.moisture > 0) {
      bed.growth = Math.min(1, bed.growth + (dt / CROPS[bed.crop].grow) * speed);
      bed.dryTime = 0;
    } else {
      bed.dryTime += dt;
      if (bed.dryTime > 14) { bed.withered = true; s.message = `A ${CROPS[bed.crop].name} withered — it went too long without water!`; }
    }
  }
  s.dayTimer += dt;
  if (s.dayTimer >= DAY_SECONDS) {
    s.dayTimer -= DAY_SECONDS;
    s.day++;
    if (s.day > DAYS_PER_SEASON) {
      s.day = 1;
      const goal = seasonGoal(s);
      const done = s.seasonHarvest >= goal.harvest || s.seasonCoins >= goal.coins;
      s.summary = { season: seasonOf(s).name, harvest: s.seasonHarvest, coins: s.seasonCoins, goalMet: done };
      s.seasonHarvest = 0; s.seasonCoins = 0;
      s.seasonIdx = (s.seasonIdx + 1) % 4;
      s.screen = 'summary';
    }
  }
}

// ---------- self-test (headless logic check) ----------
export function runSelfTest() {
  const out = [];
  const ok = (name, cond) => out.push(`${cond ? 'PASS' : 'FAIL'} ${name}`);
  const s = createState(); s.screen = 'play';
  ok('plant carrot uses 1 seed', plant(s, 0) && s.seeds.carrot === 3 && s.beds[0].crop === 'carrot');
  ok('cannot plant on occupied bed', !plant(s, 0));
  water(s, 0);
  tick(s, 20); // watered + spring speed: growth should advance
  ok('watered crop grows', s.beds[0].growth > 0.3);
  ok('unwatered crop stalls', (() => { const t = createState(); t.screen = 'play'; plant(t, 1); t.beds[1].moisture = 0; tick(t, 5); return t.beds[1].growth === 0; })());
  ok('crop withers if dry too long', (() => { const t = createState(); t.screen = 'play'; plant(t, 2); t.beds[2].moisture = 0; tick(t, 20); return t.beds[2].withered === true; })());
  s.beds[0].growth = 1;
  const coinsBefore = s.coins;
  ok('harvest adds to inventory', harvestBed(s, 0) && s.harvest.carrot === 1 && !s.beds[0].crop);
  ok('sell pays coins', sellAll(s) === 6 && s.coins === coinsBefore + 6);
  ok('buy seed spends coins', buySeed(s, 'tomato') && s.seeds.tomato === 4);
  ok('season advances after 10 days', (() => { const t = createState(); t.screen = 'play'; t.day = 10; t.dayTimer = DAY_SECONDS - 0.1; tick(t, 0.2); return t.screen === 'summary' && t.seasonIdx === 1 && t.summary !== null; })());
  ok('summer grows faster than winter', (() => {
    const a = createState(); a.screen = 'play'; a.seasonIdx = 1; plant(a, 0); water(a, 0); tick(a, 5);
    const b = createState(); b.screen = 'play'; b.seasonIdx = 3; plant(b, 0); water(b, 0); tick(b, 5);
    return a.beds[0].growth > b.beds[0].growth;
  })());
  const passed = out.filter((l) => l.startsWith('PASS')).length;
  return { lines: out, passed, total: out.length, allPass: passed === out.length };
}

// ---------- rendering ----------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 800;
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const selftest = params.get('selftest') === '1';

let state = createState();
let buttons = []; // {x,y,w,h,label,fn} rebuilt each frame

function rr(x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
}
function text(str, x, y, size, color, align = 'left', bold = false) {
  ctx.font = `${bold ? 'bold ' : ''}${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y);
}
function button(x, y, w, h, label, fill, fn, fontSize = 18) {
  rr(x, y, w, h, 10, fill); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, fontSize, '#fff', 'center', true);
  buttons.push({ x, y, w, h, fn });
}

// garden grid geometry
const GRID = { x: 300, y: 170, cols: 4, rows: 3, cw: 215, ch: 150, gap: 14 };
function bedRect(i) {
  const c = i % GRID.cols, r = Math.floor(i / GRID.cols);
  return { x: GRID.x + c * (GRID.cw + GRID.gap), y: GRID.y + r * (GRID.ch + GRID.gap), w: GRID.cw, h: GRID.ch };
}

function drawCrop(cx, baseY, key, stage, scale = 1) {
  const c = CROPS[key];
  ctx.save(); ctx.translate(cx, baseY); ctx.scale(scale, scale);
  if (stage === 0) { // seed dots — pale, visible on dark soil
    ctx.fillStyle = '#f7d774'; ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 1.5;
    [[-16, -4], [0, -8], [16, -4], [-8, -14], [8, -14]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(dx, dy, 5, 0, 7); ctx.fill(); ctx.stroke(); });
  } else if (stage === 1) { // sprout
    ctx.strokeStyle = '#2f9e44'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -14, 0, -24); ctx.stroke();
    ctx.fillStyle = '#58c24a';
    ctx.beginPath(); ctx.ellipse(-10, -20, 12, 6, -0.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10, -20, 12, 6, 0.5, 0, 7); ctx.fill();
  } else if (stage === 2) { // growing bush
    ctx.strokeStyle = '#2f9e44'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
    ctx.fillStyle = c.leaf;
    for (const [dx, dy, a] of [[-18, -26, -0.7], [18, -26, 0.7], [0, -40, 0]]) {
      ctx.beginPath(); ctx.ellipse(dx, dy, 16, 8, a, 0, 7); ctx.fill();
    }
    ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(0, -30, 8, 0, 7); ctx.fill();
  } else if (stage === 3) { // ready — big crop
    ctx.fillStyle = c.leaf;
    ctx.beginPath(); ctx.ellipse(-22, -18, 20, 9, -0.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(22, -18, 20, 9, 0.6, 0, 7); ctx.fill();
    if (key === 'carrot') {
      ctx.fillStyle = '#ff7f2a'; ctx.beginPath(); ctx.moveTo(-16, -22); ctx.lineTo(16, -22); ctx.lineTo(0, 22); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e56a12'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, -8); ctx.moveTo(-5, 2); ctx.lineTo(5, 2); ctx.stroke();
    } else if (key === 'sunflower') {
      ctx.fillStyle = '#ffd21f';
      for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 24, -34 + Math.sin(a) * 24, 12, 6, a, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#7a4a21'; ctx.beginPath(); ctx.arc(0, -34, 16, 0, 7); ctx.fill();
      ctx.fillStyle = '#5d3717'; for (const [dx, dy] of [[-6, -38], [6, -30], [0, -40], [-2, -28]]) { ctx.beginPath(); ctx.arc(dx, dy, 2, 0, 7); ctx.fill(); }
      ctx.strokeStyle = '#2f9e44'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 0); ctx.stroke();
    } else { // tomato / pumpkin — round fruit
      ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(-10, -12, 15, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(12, -10, 17, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -26, 15, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(-14, -18, 4, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = '#ffd21f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -30, 46, -0.4, Math.PI + 0.4); ctx.stroke();
  } else { // withered
    ctx.strokeStyle = '#8a6d3b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-8, -16, -14, -26); ctx.moveTo(0, 0); ctx.quadraticCurveTo(8, -14, 16, -22); ctx.stroke();
    ctx.fillStyle = '#a8874f'; ctx.beginPath(); ctx.ellipse(-14, -28, 9, 4, -0.6, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawGardener(x, y, holdingCan, scale = 1) {
  // cheerful gardener with straw hat, holding a watering can
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = '#8d6e63'; ctx.fillRect(-16, 26, 32, 44); // overalls
  ctx.fillStyle = '#ff8fab'; ctx.fillRect(-16, 26, 32, 10); // shirt top
  ctx.fillStyle = '#ffd9b3'; ctx.beginPath(); ctx.arc(0, 8, 18, 0, 7); ctx.fill(); // face
  ctx.fillStyle = '#5d4037'; ctx.beginPath(); ctx.arc(-6, 6, 2.5, 0, 7); ctx.arc(6, 6, 2.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 13, 6, 0.15, Math.PI - 0.15); ctx.stroke();
  ctx.fillStyle = '#f7d774'; ctx.beginPath(); ctx.ellipse(0, -6, 30, 9, 0, 0, 7); ctx.fill(); // hat brim
  ctx.beginPath(); ctx.arc(0, -10, 14, Math.PI, 0); ctx.fill(); // hat dome
  ctx.fillStyle = '#e07b39'; ctx.fillRect(-14, -12, 28, 4);
  ctx.fillStyle = '#8d6e63'; ctx.fillRect(-16, 70, 12, 14); ctx.fillRect(4, 70, 12, 14); // boots
  // arm + watering can
  ctx.strokeStyle = '#ffd9b3'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(14, 34); ctx.lineTo(34, 44); ctx.stroke();
  if (holdingCan) {
    ctx.fillStyle = '#4aa3df'; rr(30, 30, 34, 26, 6, '#4aa3df'); // can body
    ctx.fillStyle = '#2f7fb8'; ctx.fillRect(30, 26, 34, 6);
    ctx.strokeStyle = '#2f7fb8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(64, 40); ctx.lineTo(84, 30); ctx.stroke(); // spout
    ctx.fillStyle = '#7ec8f0'; ctx.beginPath(); ctx.arc(86, 29, 5, 0, 7); ctx.fill();
    // water droplets
    ctx.fillStyle = '#7ec8f0';
    for (const [dx, dy] of [[88, 40], [94, 48], [82, 52]]) { ctx.beginPath(); ctx.arc(dx, dy, 3, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#2f7fb8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(30, 42, 8, Math.PI / 2, Math.PI * 1.5); ctx.stroke(); // handle
  }
  ctx.restore();
}

function drawTopBar() {
  const s = seasonOf(state);
  rr(0, 0, W, 64, 0, 'rgba(46,94,34,.92)');
  text('🌱 Sprout Valley', 24, 33, 30, '#fff', 'left', true);
  text(`🪙 ${state.coins} coins`, 330, 33, 22, '#ffd21f', 'left', true);
  // season calendar (top-right)
  rr(880, 8, 376, 48, 12, 'rgba(255,255,255,.95)');
  text(`${s.name}  •  Day ${state.day} / ${DAYS_PER_SEASON}`, 900, 25, 20, '#333', 'left', true);
  text(`Growth ×${s.speed}`, 1236, 25, 15, '#2f7fb8', 'right', true);
  const frac = (state.day - 1 + state.dayTimer / DAY_SECONDS) / DAYS_PER_SEASON;
  rr(900, 41, 220, 8, 4, '#ddd'); rr(900, 41, 220 * frac, 8, 4, s.color);
  text(SEASONS.map((x, i) => (i === state.seasonIdx ? `● ${x.name.slice(0, 3)}` : `○ ${x.name.slice(0, 3)}`)).join(' '), 1130, 45, 11, '#666');
}

function drawLeftPanel() {
  rr(16, 80, 260, 576, 14, 'rgba(255,255,255,.92)');
  text('🌱 Seeds — pick one (1-4)', 28, 104, 18, '#2e5e22', 'left', true);
  CROP_KEYS.forEach((key, i) => {
    const c = CROPS[key];
    const y = 122 + i * 62;
    const sel = state.selected === key;
    rr(28, y, 236, 54, 10, sel ? '#ffe9a8' : '#f2f7e9');
    if (sel) { ctx.strokeStyle = '#e07b39'; ctx.lineWidth = 3; ctx.stroke(); }
    drawCrop(56, y + 44, key, 3, 0.55);
    text(`${i + 1}. ${c.name}`, 82, y + 16, 17, '#333', 'left', true);
    text(`grow ${c.grow}s · sells ${c.price}c · seed ${c.seedCost}c`, 82, y + 36, 12, '#666');
    text(`×${state.seeds[key]}`, 228, y + 16, 18, '#2e5e22', 'left', true);
    buttons.push({ x: 28, y, w: 236, h: 54, fn: () => { state.selected = key; state.mode = 'plant'; } });
  });
  text('🧺 Harvest inventory', 28, 392, 18, '#2e5e22', 'left', true);
  CROP_KEYS.forEach((key, i) => {
    text(`${CROPS[key].emoji} ${CROPS[key].name}: ${state.harvest[key]}`, 32, 418 + i * 24, 16, '#333');
  });
  const total = CROP_KEYS.reduce((a, k) => a + state.harvest[k], 0);
  text(`Total harvest: ${total}`, 32, 522, 16, '#2e5e22', 'left', true);
  const goal = seasonGoal(state);
  text(`Season goal: ${goal.harvest} harvest / ${goal.coins} coins`, 28, 556, 13, '#666');
  text(`Progress: ${state.seasonHarvest}/${goal.harvest} 🌾  ${state.seasonCoins}/${goal.coins} 🪙`, 28, 578, 13, '#2e5e22');
  text('🛒 Shop — click to buy a seed', 28, 612, 15, '#2e5e22', 'left', true);
  CROP_KEYS.forEach((key, i) => {
    button(28 + i * 60, 624, 54, 26, `+${CROPS[key].name.slice(0, 3)} ${CROPS[key].seedCost}c`, '#2f9e44', () => buySeed(state, key), 11);
  });
}

function drawGarden() {
  // sky / grass background
  const s = seasonOf(state);
  ctx.fillStyle = s.sky; ctx.fillRect(0, 64, W, 106);
  ctx.fillStyle = '#8fce62'; ctx.fillRect(0, 170, W, H - 170);
  ctx.fillStyle = '#7cbf52';
  for (let i = 0; i < 40; i++) { const x = (i * 97) % W, y = 180 + ((i * 53) % 560); ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
  // sun + clouds
  ctx.fillStyle = '#ffd21f'; ctx.beginPath(); ctx.arc(1180, 110, 30, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  for (const [cx, cy] of [[120, 110], [560, 95], [900, 120]]) { ctx.beginPath(); ctx.ellipse(cx, cy, 44, 16, 0, 0, 7); ctx.fill(); }
  text('🌻 My Garden — click a bed', 300, 92, 22, '#2e5e22', 'left', true);
  text(state.mode === 'plant' ? `Planting: ${CROPS[state.selected].name} (W = water, H = harvest)` : state.mode === 'water' ? 'Watering mode — click a bed to water 💧' : 'Harvest mode — click a ready crop to harvest 🧺', 300, 118, 16, '#4a6b2f');
  text('Mouse: click beds & buttons  •  Keys: 1-4 seeds, W water, H harvest, S sell, Esc title', 300, 142, 13, '#5b7a45');

  state.beds.forEach((bed, i) => {
    const r = bedRect(i);
    rr(r.x, r.y, r.w, r.h, 12, '#6b4423');
    rr(r.x + 6, r.y + 6, r.w - 12, r.h - 12, 10, '#8a5a2b');
    // soil rows
    ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 3;
    for (let k = 1; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(r.x + 14, r.y + (r.h * k) / 3); ctx.lineTo(r.x + r.w - 14, r.y + (r.h * k) / 3); ctx.stroke(); }
    const st = stageOf(bed);
    if (st >= 0) drawCrop(r.x + r.w / 2, r.y + r.h - 26, bed.crop, st, 1.15);
    // moisture bar
    rr(r.x + 12, r.y + r.h - 14, r.w - 24, 8, 4, 'rgba(0,0,0,.3)');
    if (bed.crop) rr(r.x + 12, r.y + r.h - 14, (r.w - 24) * bed.moisture, 8, 4, '#4aa3df');
    // stage label + growth bar
    if (bed.crop) {
      text(stageName(st), r.x + 12, r.y + 18, 14, '#fff', 'left', true);
      rr(r.x + 12, r.y + 30, 70, 6, 3, 'rgba(0,0,0,.3)');
      rr(r.x + 12, r.y + 30, 70 * bed.growth, 6, 3, st === 4 ? '#a8874f' : '#7ed957');
      if (bed.moisture <= 0.01 && !bed.withered && st < 3) text('💧 thirsty!', r.x + r.w - 12, r.y + 18, 13, '#bfe8ff', 'right', true);
      if (st === 3) text('✦ READY ✦', r.x + r.w / 2, r.y + 52, 15, '#ffd21f', 'center', true);
    } else {
      text('empty bed', r.x + r.w / 2, r.y + r.h / 2, 15, 'rgba(255,255,255,.75)', 'center', true);
    }
    buttons.push({ x: r.x, y: r.y, w: r.w, h: r.h, fn: () => bedClick(i) });
  });
}

function drawBottomBar() {
  rr(16, 656, 1248, 64, 14, 'rgba(46,94,34,.92)');
  const msg = state.message.length > 34 ? state.message.slice(0, 33) + '…' : state.message;
  text(`💬 ${msg}`, 32, 688, 16, '#fff');
  button(300, 664, 120, 40, '🌱 Plant (1-4)', state.mode === 'plant' ? '#e07b39' : '#5b8c3e', () => { state.mode = 'plant'; }, 15);
  button(432, 664, 120, 40, '💧 Water (W)', state.mode === 'water' ? '#2f7fb8' : '#5b8c3e', () => { state.mode = 'water'; }, 15);
  button(564, 664, 130, 40, '🧺 Harvest (H)', state.mode === 'harvest' ? '#b8860b' : '#5b8c3e', () => { state.mode = 'harvest'; }, 15);
  button(706, 664, 130, 40, '💰 Sell all', '#c9a227', () => sellAll(state), 15);
  // gardener standing at the bar's right end, holding the watering can
  drawGardener(1180, 664, true, 0.62);
}

function drawTitle() {
  ctx.fillStyle = '#a8e063'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#bfe8ff'; ctx.fillRect(0, 0, W, 300);
  ctx.fillStyle = '#ffd21f'; ctx.beginPath(); ctx.arc(1100, 90, 44, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  for (const [cx, cy] of [[200, 90], [600, 70], [900, 120]]) { ctx.beginPath(); ctx.ellipse(cx, cy, 60, 20, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#8fce62'; ctx.fillRect(0, 300, W, H - 300);
  // flower field
  for (let i = 0; i < 24; i++) { const x = 40 + (i * 53) % 1200, y = 640 + ((i * 37) % 120); drawCrop(x, y, i % 2 ? 'sunflower' : 'tomato', 3, 0.8); }
  text('🌱 SPROUT VALLEY 🌱', W / 2, 180, 64, '#2e5e22', 'center', true);
  text('A cosy little gardening game — plant, water, harvest, sell!', W / 2, 240, 24, '#4a6b2f', 'center');
  rr(W / 2 - 320, 280, 640, 150, 16, 'rgba(255,255,255,.95)');
  text('🥕 Carrot  🍅 Tomato  🎃 Pumpkin  🌻 Sunflower', W / 2, 310, 22, '#333', 'center', true);
  text('4 garden beds rows · 4 seasons · goals each season', W / 2, 348, 18, '#666', 'center');
  text('Watch out: thirsty crops wither if you forget to water!', W / 2, 382, 18, '#c0392b', 'center');
  button(W / 2 - 130, 460, 260, 60, '▶  Start Gardening', '#2f9e44', () => { state.screen = 'play'; }, 24);
  text('Click a bed to plant · W water · H harvest · S sell · 1-4 pick a seed', W / 2, 560, 17, '#2e5e22', 'center');
  drawGardener(180, 480, true);
  drawGardener(1080, 480, false);
  text('Spring Day 1 — the soil is warm and ready!', W / 2, 610, 16, '#fff', 'center', true);
}

function drawSummary() {
  drawGarden(); drawTopBar(); drawLeftPanel(); drawBottomBar();
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H);
  const sm = state.summary || { season: 'Spring', harvest: 0, coins: 0, goalMet: false };
  rr(W / 2 - 300, 180, 600, 380, 18, '#fffdf4');
  text(`🍂 ${sm.season} Season Summary`, W / 2, 230, 32, '#2e5e22', 'center', true);
  text(sm.goalMet ? '🎉 Season goal met — wonderful gardening!' : '🌱 Season goal missed — next season will be better!', W / 2, 280, 18, sm.goalMet ? '#2f9e44' : '#c0392b', 'center');
  text(`🌾 Crops harvested: ${sm.harvest}`, W / 2, 330, 22, '#333', 'center');
  text(`🪙 Coins earned: ${sm.coins}`, W / 2, 368, 22, '#333', 'center');
  text(`🌻 Total harvest so far: ${state.totalHarvest}   •   Total coins earned: ${state.totalCoinsEarned}`, W / 2, 410, 18, '#666', 'center');
  text(`Next season: ${seasonOf(state).name} (growth ×${seasonOf(state).speed})`, W / 2, 448, 18, '#2f7fb8', 'center', true);
  button(W / 2 - 130, 480, 260, 52, `▶  Start ${seasonOf(state).name}`, '#2f9e44', () => { state.screen = 'play'; state.message = `${seasonOf(state).name} has begun!`; }, 20);
}

function render() {
  buttons = [];
  if (state.screen === 'title') drawTitle();
  else if (state.screen === 'summary') drawSummary();
  else { drawGarden(); drawTopBar(); drawLeftPanel(); drawBottomBar(); }
}

function bedClick(i) {
  if (state.mode === 'plant') plant(state, i);
  else if (state.mode === 'water') water(state, i);
  else harvestBed(state, i);
}

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (W / rect.width);
  const y = (e.clientY - rect.top) * (H / rect.height);
  state.mouse = { x, y };
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.fn(); return; }
  }
});
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  state.mouse = { x: (e.clientX - rect.left) * (W / rect.width), y: (e.clientY - rect.top) * (H / rect.height) };
});
window.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '4') { state.selected = CROP_KEYS[Number(e.key) - 1]; state.mode = 'plant'; }
  else if (e.key === 'w' || e.key === 'W') state.mode = 'water';
  else if (e.key === 'h' || e.key === 'H') state.mode = 'harvest';
  else if (e.key === 's' || e.key === 'S') sellAll(state);
  else if (e.key === 'Enter' && state.screen === 'title') state.screen = 'play';
  else if (e.key === 'Escape') state.screen = 'title';
});

// ---------- boot ----------
if (shotMode) {
  state = applyShot(shotMode);
} else if (selftest) {
  const r = runSelfTest();
  const div = document.getElementById('selftest');
  div.style.display = 'block';
  div.textContent = (r.allPass ? 'SELFTEST PASS' : 'SELFTEST FAIL') + ` ${r.passed}/${r.total}\n` + r.lines.join('\n');
  document.title = (r.allPass ? 'SELFTEST PASS' : 'SELFTEST FAIL') + ` ${r.passed}/${r.total}`;
  state.screen = 'play';
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shotMode) tick(state, dt);
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
