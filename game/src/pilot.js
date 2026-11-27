// The autopilot that plays the run for the screenshots: it looks ahead at
// the hazards coming at the turkey and picks jump, slide or dash, so each
// shot is what a real run looks like — never a posed frame. It only reads
// the world state; it never writes it.
//
// Jumps are timed by seconds until the hazard's front reaches the turkey,
// not by distance: a rolling pumpkin closes in almost twice as fast as a
// hay bale, so it needs its trigger much earlier. Each threshold puts the
// hazard's overlap with the turkey inside the jump's clearing window.
import { HAZARD, TURKEY } from './tuning.js';

// Seconds before arrival to jump: the bale/fence and the oven flame pass
// slowly, the pumpkin rolls in fast.
const JUMP_WHEN = { bale: 0.3, fence: 0.3, oven: 0.3, pumpkin: 0.45 };
const SLIDE_WHEN = 0.7;

export function autopilot(state, speed) {
  const turkey = state.turkey;
  const front = TURKEY.x + TURKEY.width;
  let jump = false;
  let slide = false;

  // A hazard counts while any part of it still overlaps the turkey's run:
  // the washing line's front passes the turkey long before its tail does,
  // and the turkey must keep sliding until the whole line is past.
  const WIDTHS = { bale: 74, fence: 60, pumpkin: 64, knife: 26, line: 90, oven: 110, puddle: 120 };
  for (const hazard of state.hazards) {
    const distance = hazard.x - front;
    if (hazard.x + (WIDTHS[hazard.kind] ?? 60) < TURKEY.x || distance > 700) continue;
    if (hazard.kind === 'line') {
      if (distance / speed < SLIDE_WHEN) slide = true;
    } else if (hazard.kind === 'knife') {
      // A falling knife aimed at the turkey: jump once it is halfway down,
      // so the turkey is still airborne when the blade reaches the ground.
      if (hazard.fallen && hazard.y > 240) jump = true;
    } else if (hazard.kind === 'oven') {
      // Jump the flame jet while it fires; walk through while it rests.
      const firing = hazard.cycle < HAZARD.oven.jetSeconds;
      if (firing && distance / speed < JUMP_WHEN.oven) jump = true;
    } else if (hazard.kind === 'puddle') {
      continue;
    } else {
      const approach = hazard.kind === 'pumpkin' ? speed + HAZARD.pumpkin.rollSpeed : speed;
      if (distance / approach < JUMP_WHEN[hazard.kind]) jump = true;
    }
  }

  // A washing line arriving inside this jump's airtime: never jump into
  // it — slide instead, and dash through a knife if one comes with it.
  const lineSoon = state.hazards.some(
    (h) => h.kind === 'line' && (h.x - front) / speed < 0.9 && h.x + 90 > TURKEY.x,
  );
  const knifeNear = state.hazards.some(
    (h) => h.kind === 'knife' && h.fallen && h.y > 150 && h.x - front < 200,
  );

  // The farmer is too close: dash to rebuild the gap. Also dash through a
  // knife that is about to meet the turkey mid-jump, when a jump cannot
  // be timed around it.
  let dash = state.farmer.gap < 120 && state.dash >= 40 && state.dashing <= 0;
  if (knifeNear && !turkey.grounded && state.dash >= 40 && state.dashing <= 0) dash = true;
  if (knifeNear && lineSoon && state.dash >= 40 && state.dashing <= 0) dash = true;
  if (lineSoon) jump = false;
  if (!turkey.grounded) {
    jump = false;
    slide = false;
  }
  return { jump, slide, dash };
}
