// Meltdown House sheet geometry and stone physics: friction, curl,
// sweeping, collisions — and a house that melts. The scoring island
// shrinks every end; the ring it loses becomes open water, and any stone
// that stops in that water drowns and scores nothing.
export const SHEET = {
  halfWidth: 2.375, length: 42, hackY: 2.2, houseY: 37.5,
  houseRadii: [1.83, 1.22, 0.61, 0.15], stoneR: 0.145,
  hogY: 31.5, teeY: 37.5, backY: 39.6,
};
// Scoring-island radius per end (1-based): the house melts away under you.
export const MELT_RADII = [1.83, 1.35, 0.85, 0.45];
export function meltRadius(end) {
  return MELT_RADII[Math.max(0, Math.min(MELT_RADII.length - 1, end - 1))];
}
export function meltPercent(end) {
  return Math.round((1 - meltRadius(end) / SHEET.houseRadii[0]) * 100);
}
export const FRICTION = 1.08;          // m/s^2 on unswept ice
export const SWEPT_FRICTION = 0.72;    // sweeping polishes the path ahead
export const WATER_FRICTION = 2.6;     // meltwater grabs a stone crossing it
export const CURL = 0.055;             // lateral accel at full spin, grows as stone slows (~0.6 m of bend)

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, live: true, moving: false, trail: [], drowned: false, sink: 0 };
}
export function speed(s) { return Math.hypot(s.vx, s.vy); }
export function distToButton(s) { return Math.hypot(s.x, s.y - SHEET.houseY); }
// True while the stone's centre is over the meltwater ring: inside the
// original house, outside the island that is left.
export function inMeltwater(s, meltR) {
  const d = distToButton(s);
  return d > meltR && d <= SHEET.houseRadii[0] + SHEET.stoneR;
}
// A stone that stops in the meltwater ring drowns: it sinks where it lies,
// scores nothing, and can no longer be played off. Stones touching the
// island edge (centre within meltR + stoneR) are beached and safe.
export function settleDrowned(stones, meltR) {
  const newly = [];
  for (const s of stones) {
    if (!s.live || s.drowned || speed(s) > 0.03) continue;
    const d = distToButton(s);
    if (d > meltR + SHEET.stoneR && d <= SHEET.houseRadii[0] + SHEET.stoneR) {
      s.drowned = true; s.vx = s.vy = 0; s.moving = false; newly.push(s);
    }
  }
  return newly;
}

// Weight (release speed) that carries a stone `distance` metres on this ice.
export function weightFor(distance, swept = false) {
  return Math.sqrt(2 * (swept ? SWEPT_FRICTION : FRICTION) * Math.max(0, distance));
}
// Weight to reach the island: the stone must also punch through the
// meltwater ring, which eats speed the whole way across.
export function weightToIsland(distance, meltR) {
  const water = Math.max(0, SHEET.houseRadii[0] - meltR);
  return Math.sqrt(weightFor(distance) ** 2 + 2 * (WATER_FRICTION - FRICTION) * water);
}

export function stepStone(s, dt, sweeping, meltR = SHEET.houseRadii[0]) {
  if (s.drowned) { s.vx = s.vy = 0; s.moving = false; s.sink = Math.min(1, s.sink + dt * 1.4); return; }
  const v = speed(s);
  if (v <= 0.001) { s.vx = s.vy = 0; s.moving = false; return; }
  const ux = s.vx / v, uy = s.vy / v;
  // Curl: the turning stone bites sideways, more as it slows; sweeping
  // straightens the line while it stretches the run.
  const curlAmt = s.spin * CURL * (1.6 - Math.min(1.2, v / 6)) * (sweeping ? 0.45 : 1);
  s.vx += -uy * curlAmt * dt;
  s.vy += ux * curlAmt * dt;
  // Crossing meltwater drags hard — sweep through it or drown in it.
  const base = inMeltwater(s, meltR) ? WATER_FRICTION : (sweeping ? SWEPT_FRICTION : FRICTION);
  const decel = base * dt;
  const nv = Math.max(0, speed(s) - decel);
  const nvx = s.vx, nvy = s.vy, nm = Math.hypot(nvx, nvy) || 1;
  s.vx = nvx / nm * nv; s.vy = nvy / nm * nv;
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.moving = nv > 0.02;
  if (sweeping) {
    s.trail.push({ x: s.x, y: s.y + 0.55, life: 1 });
    if (s.trail.length > 90) s.trail.shift();
  }
  if (Math.abs(s.x) > SHEET.halfWidth + 0.4 || s.y > SHEET.length + 1 || s.y < 0) s.live = false;
}

// Equal-mass elastic collisions with a whisper of energy loss: take-outs
// transfer almost all the weight — enough to shove a rival off the island
// and into the meltwater, where it drowns. Drowned stones are gone: shots
// pass over the wreck.
export function collide(stones, onHit) {
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (!a.live || !b.live || a.drowned || b.drowned) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = SHEET.stoneR * 2;
    if (d === 0 || d >= min) continue;
    const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap; b.x += nx * overlap; b.y += ny * overlap;
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (rel <= 0) continue;
    const impulse = rel * 0.96;
    a.vx -= impulse * nx; a.vy -= impulse * ny;
    b.vx += impulse * nx; b.vy += impulse * ny;
    a.moving = b.moving = true;
    if (onHit) onHit(Math.min(1, rel / 4));
  }
}

export function anyMoving(stones) { return stones.some(s => s.live && !s.drowned && speed(s) > 0.03); }

// Standard scoring on what is left of the house: only the team owning the
// shot stone scores, one per stone closer than the opponent's best,
// counting stones touching the island. Drowned stones never score.
export function scoreEnd(stones, meltR = SHEET.houseRadii[0]) {
  const inHouse = stones.filter(s => s.live && !s.drowned && distToButton(s) <= meltR + SHEET.stoneR)
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!inHouse.length) return { team: null, points: 0, shot: null };
  const winner = inHouse[0].team;
  const bestOther = inHouse.find(s => s.team !== winner);
  const limit = bestOther ? distToButton(bestOther) : Infinity;
  const points = inHouse.filter(s => s.team === winner && distToButton(s) < limit).length;
  return { team: winner, points, shot: inHouse[0] };
}
