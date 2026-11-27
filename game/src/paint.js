// Every pixel the game shows, drawn with canvas primitives — no image
// files, no fonts from the network. All animation derives from the world
// state (state.time, state.distance), so the same seed always paints the
// same frame. Screens: title, play, paused, caught, escaped.
import { DASH, FARMER, HAZARD, PALETTE, PICKUP, RUN, STAGES, TURKEY, VIEW } from './tuning.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');

  function ellipse(x, y, rx, ry, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function rect(x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }

  function roundRect(x, y, w, h, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  function text(str, x, y, size, fill, align = 'left', weight = 'bold') {
    ctx.fillStyle = fill;
    ctx.font = `${weight} ${size}px Trebuchet MS, Verdana, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function sky(state) {
    const stage = STAGES[state.stageIndex];
    const stops = stage.name === 'FARMYARD' ? PALETTE.skyFarm : stage.name === 'THE BARN' ? PALETTE.skyBarn : PALETTE.skyKitchen;
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.groundY);
    grad.addColorStop(0, stops[0]);
    grad.addColorStop(0.6, stops[1]);
    grad.addColorStop(1, stops[2]);
    rect(0, 0, VIEW.width, VIEW.groundY, grad);
    // The low autumn sun, always in the same place for the same seed.
    ellipse(1080, 130, 62, 62, '#fff3b0');
    ellipse(1080, 130, 48, 48, '#ffe27a');
    // Clouds drift with the run, so they never repeat between shots.
    ctx.fillStyle = 'rgba(255, 246, 224, 0.85)';
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 317 - state.distance * 0.12) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + i * 38;
      ellipse(cx, cy, 66, 20, 'rgba(255, 246, 224, 0.85)');
      ellipse(cx + 34, cy + 8, 44, 16, 'rgba(255, 246, 224, 0.85)');
    }
  }

  function hills(state) {
    const parallax = state.distance * 0.35;
    ctx.fillStyle = '#8a6a3f';
    ctx.beginPath();
    ctx.moveTo(0, VIEW.groundY);
    for (let x = 0; x <= VIEW.width; x += 40) {
      const worldX = x + parallax;
      ctx.lineTo(x, VIEW.groundY - 90 - Math.sin(worldX * 0.004) * 46 - Math.sin(worldX * 0.011) * 18);
    }
    ctx.lineTo(VIEW.width, VIEW.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6e5230';
    ctx.beginPath();
    ctx.moveTo(0, VIEW.groundY);
    for (let x = 0; x <= VIEW.width; x += 40) {
      const worldX = x + parallax * 1.6;
      ctx.lineTo(x, VIEW.groundY - 40 - Math.sin(worldX * 0.006) * 26);
    }
    ctx.lineTo(VIEW.width, VIEW.groundY);
    ctx.closePath();
    ctx.fill();
  }

  function ground(state) {
    rect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY, PALETTE.ground);
    rect(0, VIEW.groundY, VIEW.width, 10, PALETTE.groundTop);
    // Wheat tufts and stones, fixed to the world so they scroll with it.
    for (let i = 0; i < 40; i += 1) {
      const wx = i * 173 + 60;
      const sx = ((wx - state.distance) % 1400 + 1400) % 1400 - 60;
      ctx.strokeStyle = PALETTE.wheat;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, VIEW.groundY + 34);
      ctx.lineTo(sx - 5, VIEW.groundY + 18);
      ctx.moveTo(sx + 8, VIEW.groundY + 34);
      ctx.lineTo(sx + 12, VIEW.groundY + 20);
      ctx.stroke();
    }
  }

  function barnBackdrop(state) {
    // Inside the barn: wooden walls, hanging lanterns, hay stacks.
    rect(0, 0, VIEW.width, VIEW.groundY, '#5d3d24');
    for (let x = 0; x < VIEW.width; x += 90) {
      rect(x, 0, 6, VIEW.groundY, '#4a2f1c');
    }
    for (let i = 0; i < 4; i += 1) {
      const lx = ((i * 380 - state.distance * 0.5) % 1400 + 1400) % 1400 - 60;
      ellipse(lx, 120, 26, 34, '#ffb03a');
      ellipse(lx, 120, 14, 20, '#fff3b0');
    }
    ellipse(180, VIEW.groundY - 30, 90, 60, '#c98a3f');
    ellipse(1120, VIEW.groundY - 24, 70, 48, '#c98a3f');
    ground(state);
  }

  function kitchenBackdrop(state) {
    // The kitchen: tiled wall, a long table, hanging pots, the oven's glow.
    rect(0, 0, VIEW.width, VIEW.groundY, PALETTE.kitchenWall);
    ctx.fillStyle = PALETTE.kitchenTile;
    for (let row = 0; row < 6; row += 1) {
      for (let col = 0; col < 16; col += 1) {
        if ((row + col) % 2 === 0) ctx.fillRect(col * 84, row * 84, 80, 80);
      }
    }
    rect(0, 0, VIEW.width, VIEW.groundY, 'rgba(93, 58, 74, 0.35)');
    for (let i = 0; i < 3; i += 1) {
      const px = 300 + i * 340;
      ctx.strokeStyle = '#2b1a10';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, 60);
      ctx.stroke();
      ellipse(px, 96, 34, 26, '#3a3a3a');
      ellipse(px, 96, 22, 16, '#555');
    }
    rect(0, 470, VIEW.width, 26, '#6b4a26');
    ground(state);
  }

  function drawTurkey(state, big = false) {
    const t = state.turkey;
    const scale = big ? 1.9 : 1;
    const cx = TURKEY.x + TURKEY.width / 2;
    const cy = t.y + (t.sliding ? TURKEY.slideHeight : TURKEY.height) / 2;
    const runCycle = state.time * 14;
    const legSwing = t.grounded ? Math.sin(runCycle) * 14 : 0;
    const blink = state.time % 3.7 < 0.12;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    if (t.invuln > 0 && Math.floor(state.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    // Tail feathers, fanned.
    ctx.fillStyle = PALETTE.turkeyFeather;
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(-26, -6);
      ctx.rotate(i * 0.38 - 0.5);
      ctx.beginPath();
      ctx.ellipse(-16, 0, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body and wing.
    ellipse(0, 6, 30, 26, PALETTE.turkeyBody);
    const wingFlap = t.grounded ? Math.sin(runCycle) * 4 : -12;
    ctx.save();
    ctx.translate(-4, 2);
    ctx.rotate(wingFlap * 0.02);
    ellipse(-4, 0, 18, 12, PALETTE.turkeyDark);
    ctx.restore();
    // Legs: running cycle on the ground, tucked in the air.
    ctx.strokeStyle = '#e8862a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (t.grounded) {
      ctx.beginPath();
      ctx.moveTo(-8, 28);
      ctx.lineTo(-8 + legSwing, 40);
      ctx.moveTo(8, 28);
      ctx.lineTo(8 - legSwing, 40);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-8, 28);
      ctx.lineTo(-2, 38);
      ctx.moveTo(8, 28);
      ctx.lineTo(14, 38);
      ctx.stroke();
    }
    // Head, beak, wattle, eye.
    ellipse(24, -26, 15, 14, PALETTE.turkeyBody);
    ctx.fillStyle = '#f59e1b';
    ctx.beginPath();
    ctx.moveTo(36, -30);
    ctx.lineTo(52, -24);
    ctx.lineTo(36, -19);
    ctx.closePath();
    ctx.fill();
    ellipse(30, -14, 6, 9, PALETTE.turkeyRed);
    if (!blink) ellipse(28, -30, 3, 4, '#1a1a1a');
    // The turkey's comb: three red bumps, because it is Thanksgiving.
    ctx.fillStyle = PALETTE.turkeyRed;
    ellipse(18, -40, 5, 5, PALETTE.turkeyRed);
    ellipse(25, -42, 5, 5, PALETTE.turkeyRed);
    ellipse(32, -40, 5, 5, PALETTE.turkeyRed);
    ctx.restore();
  }

  function drawFarmer(state) {
    const gap = state.farmer.gap;
    const x = TURKEY.x - gap - 30;
    if (x < -160) return;
    const bob = Math.sin(state.time * 11) * 4;
    const close = gap < 130;
    ctx.save();
    ctx.translate(x, VIEW.groundY - 92 + bob);
    // Overalls, shirt, arms reaching for the turkey.
    rect(-26, -8, 52, 84, '#2e4a6b');
    ellipse(0, -22, 30, 26, PALETTE.farmerShirt);
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(18, -28);
    ctx.lineTo(52 + (close ? 14 : 0), -38);
    ctx.moveTo(-18, -28);
    ctx.lineTo(-44, -10);
    ctx.stroke();
    // Head, moustache, straw hat, and the carving knife in his hand.
    ellipse(0, -52, 20, 20, PALETTE.farmerSkin);
    ellipse(0, -44, 14, 5, '#7a5a34');
    ellipse(-7, -56, 3, 3, '#1a1a1a');
    ellipse(7, -56, 3, 3, '#1a1a1a');
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -66, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -70, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(56 + (close ? 14 : 0), -40);
    ctx.rotate(0.7);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.fillRect(-4, -34, 8, 52);
    ctx.fillStyle = '#3a2415';
    ctx.fillRect(-5, 18, 10, 18);
    ctx.restore();
    ctx.restore();
    // His shout, when he has one.
    if (state.shoutTimer > 0 && x > -40) {
      const sx = clamp(x + 40, 90, 1100);
      roundRect(sx, 96, 300, 44, 12, 'rgba(255, 246, 224, 0.95)');
      ctx.strokeStyle = PALETTE.hudInk;
      ctx.lineWidth = 3;
      ctx.strokeRect(sx, 96, 300, 44);
      text(state.shout, sx + 150, 119, 20, PALETTE.hudInk, 'center');
    }
  }

  function drawHazard(state, hazard) {
    const h = hazard;
    if (h.kind === 'bale') {
      ellipse(h.x + 37, h.y + 34, 40, 30, '#d9a441');
      ellipse(h.x + 37, h.y + 34, 28, 20, '#e8b64c');
      ctx.strokeStyle = '#a4713f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(h.x + 37, h.y + 34, 24, 0.3, Math.PI - 0.3);
      ctx.stroke();
    } else if (h.kind === 'fence') {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(h.x, h.y + 10, 8, 68);
      ctx.fillRect(h.x + 52, h.y + 10, 8, 68);
      ctx.fillRect(h.x - 6, h.y + 16, 72, 10);
      ctx.fillRect(h.x - 6, h.y + 46, 72, 10);
    } else if (h.kind === 'pumpkin') {
      ctx.save();
      ctx.translate(h.x + 32, h.y + 30);
      ctx.rotate(h.spin || 0);
      ellipse(0, 0, 32, 28, '#e8762a');
      ctx.strokeStyle = '#b85a1a';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.ellipse(i * 10, 0, 8, 26, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      rect(h.x + 28, h.y - 8, 8, 10, '#3f7a2a');
    } else if (h.kind === 'knife') {
      if (!h.fallen) {
        // The warning: a red target on the ground where it will land.
        ctx.strokeStyle = PALETTE.danger;
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.ellipse(h.x + 13, VIEW.groundY + 6, 34, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        text('!', h.x + 13, VIEW.groundY - 24, 30, PALETTE.danger, 'center');
      }
      ctx.save();
      ctx.translate(h.x + 13, h.y + 37);
      ctx.rotate(0.12);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.fillRect(-5, -37, 10, 56);
      ctx.fillStyle = '#3a2415';
      ctx.fillRect(-6, 19, 12, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-3, -30, 3, 30);
      ctx.restore();
    } else if (h.kind === 'line') {
      ctx.strokeStyle = '#3a2415';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(h.x - 10, h.y - 8);
      ctx.lineTo(h.x - 10, VIEW.groundY);
      ctx.moveTo(h.x + 100, h.y - 8);
      ctx.lineTo(h.x + 100, VIEW.groundY);
      ctx.stroke();
      ctx.strokeStyle = '#2b1a10';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(h.x - 10, h.y);
      ctx.lineTo(h.x + 100, h.y);
      ctx.stroke();
      ctx.fillStyle = '#f2e3c6';
      ctx.fillRect(h.x + 18, h.y, 26, 34);
      ctx.fillStyle = '#3f6fb0';
      ctx.fillRect(h.x + 56, h.y, 26, 30);
    } else if (h.kind === 'oven') {
      const firing = h.cycle < HAZARD.oven.jetSeconds;
      ctx.fillStyle = '#4a4a52';
      ctx.fillRect(h.x, h.y, 110, 150);
      ctx.fillStyle = '#2b2b30';
      ctx.fillRect(h.x + 12, h.y + 16, 86, 60);
      ctx.fillStyle = firing ? PALETTE.flameCore : '#3a2a20';
      ctx.fillRect(h.x + 18, h.y + 22, 74, 48);
      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(h.x + 12, h.y + 92, 86, 8);
      text('OVEN', h.x + 55, h.y + 128, 18, '#e8dcc8', 'center');
      if (firing) {
        // The flame jet across the floor: jump it, never stand in it.
        const flicker = Math.sin(state.time * 31) * 6;
        ctx.fillStyle = PALETTE.flame;
        ctx.beginPath();
        ctx.moveTo(h.x, VIEW.groundY - 46);
        ctx.lineTo(h.x - 110, VIEW.groundY - 30 + flicker);
        ctx.lineTo(h.x - 110, VIEW.groundY);
        ctx.lineTo(h.x, VIEW.groundY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.flameCore;
        ctx.beginPath();
        ctx.moveTo(h.x, VIEW.groundY - 30);
        ctx.lineTo(h.x - 84, VIEW.groundY - 18 + flicker);
        ctx.lineTo(h.x - 84, VIEW.groundY);
        ctx.lineTo(h.x, VIEW.groundY);
        ctx.closePath();
        ctx.fill();
        text('HOT!', h.x - 60, VIEW.groundY - 64, 22, PALETTE.danger, 'center');
      }
    } else if (h.kind === 'puddle') {
      ellipse(h.x + 60, h.y + 9, 60, 9, '#4a7fb0');
      ellipse(h.x + 60, h.y + 7, 44, 6, '#6fa3d0');
    }
  }

  function drawPickup(state, pickup) {
    const bob = Math.sin(state.time * 5 + pickup.x * 0.01) * 4;
    if (pickup.kind === 'pie') {
      ctx.fillStyle = '#a4713f';
      ctx.beginPath();
      ctx.moveTo(pickup.x, pickup.y + 40);
      ctx.lineTo(pickup.x + 46, pickup.y + 40);
      ctx.lineTo(pickup.x + 23, pickup.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e8dcc8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pickup.x + 10, pickup.y + 26);
      ctx.lineTo(pickup.x + 36, pickup.y + 26);
      ctx.stroke();
    } else {
      const gold = pickup.kind === 'goldCorn';
      if (gold) {
        ctx.fillStyle = 'rgba(255, 215, 90, 0.35)';
        ellipse(pickup.x + 22, pickup.y + 22 + bob, 30, 30, 'rgba(255, 215, 90, 0.35)');
      }
      ellipse(pickup.x + 22, pickup.y + 22 + bob, 14, 20, gold ? '#ffd75a' : '#f2c531');
      ctx.strokeStyle = gold ? '#b8860b' : '#c9a227';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(pickup.x + 22 + i * 7, pickup.y + 6 + bob);
        ctx.lineTo(pickup.x + 22 + i * 7, pickup.y + 38 + bob);
        ctx.stroke();
      }
      ctx.fillStyle = '#3f7a2a';
      ellipse(pickup.x + 22, pickup.y + 44 + bob, 12, 5, '#3f7a2a');
    }
  }

  function drawHud(state, best) {
    // Top bar: score left, stage + distance progress centre, lives right.
    roundRect(16, 14, 300, 64, 12, PALETTE.hudPanel);
    text(`SCORE ${Math.floor(state.score)}`, 32, 36, 26, PALETTE.cream);
    text(`BEST ${best}`, 32, 62, 16, '#ffd75a');
    roundRect(490, 14, 300, 72, 12, PALETTE.hudPanel);
    text(STAGES[state.stageIndex].name, 640, 34, 22, PALETTE.cream, 'center');
    const progress = clamp(state.metres / RUN.escapeMetres, 0, 1);
    rect(510, 56, 260, 8, 'rgba(255, 246, 224, 0.3)');
    rect(510, 56, 260 * progress, 8, '#ffd75a');
    text(`${Math.floor(state.metres)} m / ${RUN.escapeMetres} m`, 640, 74, 13, PALETTE.cream, 'center');
    roundRect(964, 14, 300, 64, 12, PALETTE.hudPanel);
    let hearts = '';
    for (let i = 0; i < RUN.lives; i += 1) hearts += i < state.lives ? '♥ ' : '♡ ';
    text(hearts.trim(), 980, 36, 26, '#ff6b5e');
    const dashW = 150 * (state.dash / DASH.max);
    text('DASH', 980, 62, 14, PALETTE.cream);
    rect(1040, 56, 150, 10, 'rgba(255, 246, 224, 0.3)');
    rect(1040, 56, dashW, 10, state.dash >= DASH.cost ? '#7ed07e' : '#888');
    // The farmer's gap: a red bar that fills as he closes in.
    const closeness = 1 - clamp(state.farmer.gap / FARMER.maxGap, 0, 1);
    roundRect(16, 640, 260, 56, 12, PALETTE.hudPanel);
    text('FARMER', 32, 660, 16, '#ffb0a0');
    rect(32, 672, 200, 10, 'rgba(255, 246, 224, 0.3)');
    rect(32, 672, 200 * closeness, 10, closeness > 0.7 ? PALETTE.danger : '#ff9e5e');
    if (closeness > 0.7 && Math.floor(state.time * 4) % 2 === 0) {
      text("HE'S RIGHT BEHIND YOU!", 292, 678, 20, PALETTE.danger);
    }
    // The stage banner, while it lasts, on a dark panel so it reads over
    // lanterns, tiles and sky alike.
    if (state.bannerTimer > 0) {
      ctx.globalAlpha = clamp(state.bannerTimer, 0, 1);
      const width = state.banner.length * 19 + 40;
      roundRect(640 - width / 2, 106, width, 48, 12, 'rgba(43, 26, 16, 0.78)');
      text(state.banner, 640, 131, 34, PALETTE.cream, 'center');
      ctx.globalAlpha = 1;
    }
  }

  function drawTitle(state, best) {
    sky(state);
    hills(state);
    // The farm at rest behind the title: barn, fence, wheat.
    ctx.fillStyle = PALETTE.barnRed;
    ctx.fillRect(880, 380, 260, 220);
    ctx.fillStyle = PALETTE.barnCream;
    ctx.beginPath();
    ctx.moveTo(860, 380);
    ctx.lineTo(1010, 300);
    ctx.lineTo(1160, 380);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5e3a1a';
    ctx.fillRect(970, 470, 80, 130);
    ground(state);
    // The hero turkey, big, centre-left; the farmer's silhouette right.
    const hero = { ...state, turkey: { ...state.turkey, y: VIEW.groundY - TURKEY.height } };
    ctx.save();
    ctx.translate(180, 40);
    drawTurkey(hero, true);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.translate(1120, 0);
    ctx.scale(-1, 1);
    const farmerState = { ...state, farmer: { gap: 60 }, shoutTimer: 0 };
    drawFarmer(farmerState);
    ctx.restore();
    // Title block: a dark offset under each line, so the words read over
    // the clouds drifting behind them.
    text('GOBBLE RUN', 644, 154, 92, 'rgba(43, 26, 16, 0.55)', 'center');
    text('GOBBLE RUN', 640, 150, 92, PALETTE.cream, 'center');
    text('THE GREAT THANKSGIVING ESCAPE', 642, 220, 30, 'rgba(43, 26, 16, 0.55)', 'center');
    text('THE GREAT THANKSGIVING ESCAPE', 640, 218, 30, '#ffd75a', 'center');
    text('The farmer wants dinner. You are dinner. RUN.', 640, 262, 22, PALETTE.cream, 'center');
    roundRect(390, 300, 500, 92, 14, PALETTE.hudPanel);
    text('SPACE / CLICK — JUMP      ↓ — SLIDE UNDER', 640, 326, 20, PALETTE.cream, 'center');
    text('SHIFT — DASH      P — PAUSE      M — SOUND', 640, 360, 20, PALETTE.cream, 'center');
    if (Math.floor(state.time * 1.6) % 2 === 0) {
      text('PRESS SPACE OR CLICK TO RUN', 640, 440, 28, '#fff3b0', 'center');
    }
    if (best > 0) text(`BEST ESCAPE: ${best} PTS`, 640, 486, 20, '#ffd75a', 'center');
    text('Farmyard → Barn → Kitchen → the woods. 1,200 m to freedom.', 640, 660, 18, PALETTE.cream, 'center');
  }

  function drawEnd(state, best, escaped) {
    if (escaped) {
      // The woods: dark green, fireflies, the turkey free at last.
      rect(0, 0, VIEW.width, VIEW.height, '#1d3a24');
      ctx.fillStyle = '#2a5233';
      for (let i = 0; i < 8; i += 1) {
        const tx = i * 180 + 40;
        ctx.beginPath();
        ctx.moveTo(tx, 720);
        ctx.lineTo(tx + 30, 300);
        ctx.lineTo(tx + 60, 720);
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 0; i < 12; i += 1) {
        const fx = (i * 211 + Math.floor(state.time * 30) * 7) % 1280;
        const fy = 120 + ((i * 97) % 380);
        ellipse(fx, fy, 4, 4, 'rgba(255, 243, 176, 0.9)');
      }
      ground(state);
      // The turkey itself, free in the woods at the bottom left.
      const free = { ...state, turkey: { ...state.turkey, y: VIEW.groundY - TURKEY.height, invuln: 0 } };
      ctx.save();
      ctx.translate(-128, -34);
      drawTurkey(free, true);
      ctx.restore();
      roundRect(280, 500, 170, 44, 12, 'rgba(255, 246, 224, 0.95)');
      text('GOBBLE!', 365, 523, 22, PALETTE.hudInk, 'center');
      text('ESCAPED!', 640, 150, 96, '#a8e6a1', 'center');
      text('The turkey made it to the woods. Thanksgiving is cancelled.', 640, 222, 26, PALETTE.cream, 'center');
    } else {
      rect(0, 0, VIEW.width, VIEW.height, 'rgba(20, 8, 8, 0.82)');
      text('CAUGHT!', 640, 150, 96, '#ff6b5e', 'center');
      text('The farmer got his dinner. The turkey did not escape.', 640, 222, 26, PALETTE.cream, 'center');
    }
    roundRect(440, 280, 400, 130, 14, PALETTE.hudPanel);
    text(`SCORE ${Math.floor(state.score)}`, 640, 316, 30, PALETTE.cream, 'center');
    text(`DISTANCE ${Math.floor(state.metres)} m`, 640, 352, 22, PALETTE.cream, 'center');
    text(`BEST ${best}`, 640, 386, 22, '#ffd75a', 'center');
    if (Math.floor(state.time * 1.6) % 2 === 0) {
      text('PRESS SPACE OR CLICK TO RUN AGAIN', 640, 480, 26, '#fff3b0', 'center');
    }
  }

  function drawWorld(state, best) {
    const stage = STAGES[state.stageIndex];
    if (stage.name === 'THE BARN') barnBackdrop(state);
    else if (stage.name === 'THE KITCHEN') kitchenBackdrop(state);
    else {
      sky(state);
      hills(state);
      ground(state);
    }
    for (const pickup of state.pickups) drawPickup(state, pickup);
    for (const hazard of state.hazards) drawHazard(state, hazard);
    drawFarmer(state);
    drawTurkey(state);
    drawHud(state, best);
  }

  function draw(state, screen, best) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_OVER) drawEnd(state, best, false);
    else if (screen === SCREEN_ESCAPED) drawEnd(state, best, true);
    else {
      drawWorld(state, best);
      if (screen === SCREEN_PAUSED) {
        rect(0, 0, VIEW.width, VIEW.height, 'rgba(20, 8, 8, 0.6)');
        text('PAUSED', 640, 330, 72, PALETTE.cream, 'center');
        text('Press P or Space to keep running', 640, 400, 24, PALETTE.cream, 'center');
      }
    }
  }

  return { draw };
}
