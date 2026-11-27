// Every number the turkey run is tuned by, in one place: canvas size, the
// turkey's physics, the farmer's chase, the hazard tables per stage, and
// the autumn palette. No other file hard-codes a gameplay number.
export const VIEW = { width: 1280, height: 720, groundY: 600 };

export const TURKEY = {
  x: 300,
  width: 76,
  height: 84,
  slideHeight: 46,
  jumpVelocity: -740,
  gravity: 1600,
  slideSeconds: 0.5,
  invulnSeconds: 1.4,
};

export const FARMER = {
  startGap: 260,
  maxGap: 420,
  minGap: 0,
  cleanGainPerSecond: 7,
  hitLoss: 90,
  mudLossPerSecond: 55,
  throwEverySeconds: 8,
};

export const DASH = { cost: 40, seconds: 0.5, multiplier: 1.6, regenPerSecond: 12, max: 100 };

export const RUN = {
  baseSpeed: 330,
  stageSpeedBonus: 55,
  pxPerMetre: 10,
  escapeMetres: 1200,
  lives: 3,
};

// Distance (metres) where each stage begins, and what it adds.
export const STAGES = [
  { name: 'FARMYARD', start: 0, speed: 0, spawnGap: [1.15, 1.7], hazards: ['bale', 'fence', 'pumpkin'] },
  { name: 'THE BARN', start: 400, speed: 1, spawnGap: [0.95, 1.45], hazards: ['bale', 'fence', 'pumpkin', 'knife', 'line'] },
  { name: 'THE KITCHEN', start: 800, speed: 2, spawnGap: [0.8, 1.25], hazards: ['bale', 'fence', 'pumpkin', 'knife', 'line', 'oven'] },
];

export const HAZARD = {
  bale: { width: 74, height: 62, y: VIEW.groundY - 62 },
  fence: { width: 60, height: 78, y: VIEW.groundY - 78 },
  pumpkin: { width: 64, height: 58, y: VIEW.groundY - 58, rollSpeed: 260 },
  knife: { width: 26, height: 74, fallSpeed: 500, warnSeconds: 0.55 },
  line: { width: 90, height: 26, y: VIEW.groundY - 132 },
  oven: { width: 110, height: 150, y: VIEW.groundY - 150, jetSeconds: 0.9, cycleSeconds: 2.6 },
  puddle: { width: 120, height: 18, y: VIEW.groundY - 18 },
};

export const PICKUP = {
  corn: { width: 44, height: 44, points: 100 },
  goldCorn: { width: 44, height: 44, points: 300 },
  pie: { width: 46, height: 40, points: 250 },
};

export const SCORE = { perMetre: 2, corn: 100, goldCorn: 300, pie: 250, escapeBonus: 500 };

// One autumn palette for the whole game; each stage shifts the sky.
export const PALETTE = {
  skyFarm: ['#ffd9a0', '#ff9e5e', '#e86a4a'],
  skyBarn: ['#f7c873', '#e07b4f', '#8f4a3a'],
  skyKitchen: ['#3a2a3a', '#6b3345', '#a8543f'],
  ground: '#7a5230',
  groundTop: '#a4713f',
  wheat: '#e8b64c',
  barnRed: '#b03a2e',
  barnCream: '#f2e3c6',
  kitchenWall: '#5d3a4a',
  kitchenTile: '#e8dcc8',
  turkeyBody: '#8a5a2b',
  turkeyDark: '#5e3a1a',
  turkeyFeather: '#c98a3f',
  turkeyRed: '#d43d2a',
  farmerShirt: '#3f6fb0',
  farmerHat: '#6b4a26',
  farmerSkin: '#f0c08a',
  knifeBlade: '#dfe6ea',
  flame: '#ffb03a',
  flameCore: '#fff3b0',
  hudInk: '#2b1a10',
  hudPanel: 'rgba(43, 26, 16, 0.72)',
  cream: '#fff6e0',
  danger: '#e0311e',
  good: '#3f9e4d',
};
