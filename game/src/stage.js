// The screenshot scenes behind ?shot=title|farm|kitchen|escaped. Each one
// plays the real rules forward from a fresh world for a fixed time, steered
// by the autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { STEP } from './farm.js';
import { autopilot } from './pilot.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './paint.js';

const TITLE_SECONDS = 5;
const FARM_SECONDS = 10;
const KITCHEN_EXTRA_SECONDS = 6;
const LIMIT_SECONDS = 600;

function runFor(world, seconds) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const state = world.state;
    if (state.over) break;
    world.step(STEP, autopilot(state, world.speed()));
  }
}

function runUntil(world, test) {
  for (let i = 0; i < LIMIT_SECONDS / STEP; i += 1) {
    const state = world.state;
    if (state.over || test(state)) break;
    world.step(STEP, autopilot(state, world.speed()));
  }
}

/**
 * Set `world` to the named scene (title, farm, kitchen or escaped; any
 * other name is title) and return the screen to draw over it and the best
 * score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'farm') {
    runFor(world, FARM_SECONDS);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'kitchen') {
    runUntil(world, (state) => state.stageIndex === 2);
    runFor(world, KITCHEN_EXTRA_SECONDS);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'escaped') {
    runUntil(world, (state) => state.over === 'escaped');
    return { screen: world.state.over === 'escaped' ? SCREEN_ESCAPED : SCREEN_OVER, best: Math.floor(world.state.score) };
  }
  runFor(world, TITLE_SECONDS);
  return { screen: SCREEN_TITLE, best: 0 };
}
