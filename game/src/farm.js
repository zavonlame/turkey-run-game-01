// The turkey run itself: a side-scrolling escape with no DOM in it, so the
// same file runs in the browser and in the logic tests. The turkey runs
// right on its own; the world scrolls left. The farmer chases from behind
// (the gap), hazards come at the turkey, corn is worth points, and the run
// ends caught (gap gone, or lives gone) or escaped (1,200 metres).
import { DASH, FARMER, HAZARD, PICKUP, RUN, SCORE, STAGES, TURKEY, VIEW } from './tuning.js';
import { createRng } from './rng.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_STAGE = 4;
export const EVENT_PICKUP = 8;
export const EVENT_SPOTTED = 16;

export const STEP = 1 / 60;

const SHOUTS = ['COME BACK HERE!', 'MY DINNER!', 'TOO SLOW, BIRD!', 'GET BACK HERE!', 'THANKSGIVING IS COMING!'];
const SHOUT_CAUGHT = 'GOTCHA, DINNER!';
const SHOUT_ESCAPED = '...COME BACK!';

function stageFor(metres) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (metres >= STAGES[i].start) index = i;
  }
  return index;
}

function turkeyBox(state) {
  const height = state.turkey.sliding ? TURKEY.slideHeight : TURKEY.height;
  return { x: TURKEY.x, y: state.turkey.y, width: TURKEY.width, height };
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(seed) {
  const rng = createRng(seed);
  let state = null;

  function reset() {
    state = {
      seed,
      time: 0,
      distance: 0,
      metres: 0,
      score: 0,
      lives: RUN.lives,
      dash: DASH.max,
      dashing: 0,
      stageIndex: 0,
      turkey: { y: VIEW.groundY - TURKEY.height, vy: 0, grounded: true, sliding: false, slideTimer: 0, invuln: 0 },
      farmer: { gap: FARMER.startGap, throwing: FARMER.throwEverySeconds },
      hazards: [],
      pickups: [],
      spawnTimer: 1.1,
      pickupTimer: 2.2,
      over: null,
      events: 0,
      shout: 'GOBBLE GOBBLE!',
      shoutTimer: 2.2,
      banner: 'FARMYARD — RUN!',
      bannerTimer: 2.4,
      spotted: false,
      escapeFlash: 0,
    };
  }

  function speed() {
    const stage = STAGES[state.stageIndex];
    const base = RUN.baseSpeed + stage.speed * RUN.stageSpeedBonus;
    return state.dashing > 0 ? base * DASH.multiplier : base;
  }

  // A thrown knife must land where the turkey will be: it falls for
  // warn + fall seconds while the world scrolls, so aim that far ahead.
  function knifeLead() {
    const fallSeconds = HAZARD.knife.warnSeconds + (VIEW.groundY + 90) / HAZARD.knife.fallSpeed;
    return speed() * fallSeconds;
  }

  function spawnHazard() {
    const stage = STAGES[state.stageIndex];
    const kind = rng.pick(stage.hazards);
    const x = VIEW.width + rng.range(0, 220);
    if (kind === 'knife') {
      state.hazards.push({ kind, x: TURKEY.x + knifeLead() + rng.range(-30, 90), y: -90, warn: HAZARD.knife.warnSeconds, fallen: false });
      return;
    }
    if (kind === 'oven') {
      state.hazards.push({ kind, x, y: HAZARD.oven.y, cycle: rng.range(0, HAZARD.oven.cycleSeconds) });
      return;
    }
    if (kind === 'pumpkin') {
      state.hazards.push({ kind, x, y: HAZARD.pumpkin.y, spin: 0 });
      return;
    }
    const spec = HAZARD[kind];
    state.hazards.push({ kind, x, y: spec.y });
  }

  function spawnPickups() {
    // A small arc of corn, sometimes gold, very rarely a pie slice.
    const roll = rng.next();
    const kind = roll < 0.06 ? 'pie' : roll < 0.22 ? 'goldCorn' : 'corn';
    const baseX = VIEW.width + rng.range(40, 260);
    const lift = rng.chance(0.5) ? 130 : 0;
    for (let i = 0; i < 3; i += 1) {
      state.pickups.push({
        kind,
        x: baseX + i * 56,
        y: VIEW.groundY - 70 - lift - Math.sin((i / 2) * Math.PI) * 46,
        taken: false,
      });
    }
  }

  function hazardBox(hazard) {
    // A puddle never hurts: it only slows the turkey and lets the farmer
    // close in. Every other hazard has a real hit box.
    if (hazard.kind === 'puddle') return null;
    if (hazard.kind === 'oven') {
      // Only the flame jet hurts, and only while it is firing.
      const firing = hazard.cycle < HAZARD.oven.jetSeconds;
      if (!firing) return null;
      return { x: hazard.x - 110, y: VIEW.groundY - 46, width: 120, height: 46 };
    }
    const spec = HAZARD[hazard.kind];
    if (hazard.kind === 'knife') {
      if (!hazard.fallen) return null;
      return { x: hazard.x, y: hazard.y, width: spec.width, height: spec.height };
    }
    return { x: hazard.x, y: hazard.y, width: spec.width, height: spec.height };
  }

  function step(dt, input) {
    if (state.over) return 0;
    state.events = 0;
    state.time += dt;
    const turkey = state.turkey;

    // The stage grows harder as the turkey gets further from the farm.
    const stageIndex = stageFor(state.metres);
    if (stageIndex !== state.stageIndex) {
      state.stageIndex = stageIndex;
      state.banner = `${STAGES[stageIndex].name} — HE'S RIGHT BEHIND YOU!`;
      state.bannerTimer = 2.4;
      state.events |= EVENT_STAGE;
    }

    // Jump, slide and dash.
    if (input.jump && turkey.grounded) {
      turkey.vy = TURKEY.jumpVelocity;
      turkey.grounded = false;
      turkey.sliding = false;
    }
    if (input.slide && turkey.grounded && !turkey.sliding) {
      turkey.sliding = true;
      turkey.slideTimer = TURKEY.slideSeconds;
    }
    if (turkey.sliding) {
      turkey.slideTimer -= dt;
      if (turkey.slideTimer <= 0) turkey.sliding = false;
    }
    if (input.dash && state.dash >= DASH.cost && state.dashing <= 0) {
      state.dash -= DASH.cost;
      state.dashing = DASH.seconds;
    }
    if (state.dashing > 0) state.dashing -= dt;
    if (state.dash < DASH.max) state.dash = Math.min(DASH.max, state.dash + DASH.regenPerSecond * dt);

    // Gravity and the ground.
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    const floor = VIEW.groundY - (turkey.sliding ? TURKEY.slideHeight : TURKEY.height);
    if (turkey.y >= floor) {
      turkey.y = floor;
      turkey.vy = 0;
      turkey.grounded = true;
    } else {
      turkey.grounded = false;
    }
    if (turkey.invuln > 0) turkey.invuln -= dt;

    // The run itself: distance, score, and the farmer's gap. Mud never
    // slows the world — it only lets the farmer close in — so a hazard's
    // arrival time never changes under the turkey's feet.
    const runSpeed = speed();
    const effectiveSpeed = runSpeed;
    const inMud = state.hazards.some(
      (h) => h.kind === 'puddle' && turkeyBox(state).x + turkeyBox(state).width > h.x && turkeyBox(state).x < h.x + HAZARD.puddle.width,
    );
    state.distance += effectiveSpeed * dt;
    state.metres = state.distance / RUN.pxPerMetre;
    state.score += (effectiveSpeed * dt * SCORE.perMetre) / RUN.pxPerMetre;
    const prevGap = state.farmer.gap;
    state.farmer.gap = Math.min(FARMER.maxGap, state.farmer.gap + FARMER.cleanGainPerSecond * dt);
    if (inMud) state.farmer.gap -= FARMER.mudLossPerSecond * dt;
    if (prevGap >= 130 && state.farmer.gap < 130) {
      state.events |= EVENT_SPOTTED;
      state.shout = 'I SEE YOU, BIRD!';
      state.shoutTimer = 1.6;
    }

    // The farmer throws a carving knife every few seconds.
    state.farmer.throwing -= dt;
    if (state.farmer.throwing <= 0) {
      state.farmer.throwing = FARMER.throwEverySeconds;
      state.hazards.push({ kind: 'knife', x: TURKEY.x + knifeLead() + rng.range(-30, 90), y: -90, warn: HAZARD.knife.warnSeconds, fallen: false });
    }

    // New hazards and pickups roll in from the right.
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnHazard();
      const gap = STAGES[state.stageIndex].spawnGap;
      state.spawnTimer = rng.range(gap[0], gap[1]);
      if (rng.chance(0.22)) {
        state.hazards.push({ kind: 'puddle', x: VIEW.width + rng.range(0, 160), y: HAZARD.puddle.y });
      }
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickups();
      state.pickupTimer = rng.range(2.6, 4.4);
    }

    // Hazards scroll left; knives fall; ovens cycle their flame.
    for (const hazard of state.hazards) {
      if (hazard.kind === 'knife') {
        if (hazard.warn > 0) {
          hazard.warn -= dt;
          if (hazard.warn <= 0) hazard.fallen = true;
        } else {
          hazard.y += HAZARD.knife.fallSpeed * dt;
        }
      } else if (hazard.kind === 'pumpkin') {
        hazard.x -= HAZARD.pumpkin.rollSpeed * dt;
        hazard.spin += dt * 9;
      } else if (hazard.kind === 'oven') {
        hazard.cycle = (hazard.cycle + dt) % HAZARD.oven.cycleSeconds;
      }
      hazard.x -= effectiveSpeed * dt;
    }
    state.hazards = state.hazards.filter((h) => h.x > -260 && h.y < VIEW.height + 120);
    for (const pickup of state.pickups) pickup.x -= effectiveSpeed * dt;
    state.pickups = state.pickups.filter((p) => !p.taken && p.x > -80);

    // Pickups: corn is points, pie is a life.
    const box = turkeyBox(state);
    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      const spec = PICKUP[pickup.kind];
      if (overlaps(box, { x: pickup.x, y: pickup.y, width: spec.width, height: spec.height })) {
        pickup.taken = true;
        state.score += spec.points;
        state.events |= EVENT_PICKUP;
        if (pickup.kind === 'pie' && state.lives < RUN.lives) state.lives += 1;
      }
    }

    // Hits: a hazard costs a life and the farmer closes in.
    if (turkey.invuln <= 0 && state.dashing <= 0) {
      for (const hazard of state.hazards) {
        const hbox = hazardBox(hazard);
        if (hbox && overlaps(box, hbox)) {
          state.lives -= 1;
          turkey.invuln = TURKEY.invulnSeconds;
          state.farmer.gap -= FARMER.hitLoss;
          state.events |= EVENT_HIT;
          state.shout = rng.pick(SHOUTS);
          state.shoutTimer = 1.6;
          break;
        }
      }
    }

    // Caught: no lives left, or the farmer's hands close on the turkey.
    if (state.lives <= 0 || state.farmer.gap <= FARMER.minGap) {
      state.over = 'caught';
      state.events |= EVENT_OVER;
      state.shout = SHOUT_CAUGHT;
      state.shoutTimer = 3;
      return state.events;
    }

    // Escaped: 1,200 metres, through the woods gate.
    if (state.metres >= RUN.escapeMetres) {
      state.over = 'escaped';
      state.score += SCORE.escapeBonus;
      state.events |= EVENT_OVER;
      state.shout = SHOUT_ESCAPED;
      state.shoutTimer = 3;
      return state.events;
    }

    // Shouts and banners fade.
    if (state.shoutTimer > 0) state.shoutTimer -= dt;
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    return state.events;
  }

  reset();

  return {
    get state() {
      return state;
    },
    reset,
    step,
    stageFor,
    speed,
  };
}
