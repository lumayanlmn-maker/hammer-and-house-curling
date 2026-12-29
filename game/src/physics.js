// Curling sheet geometry and stone physics: friction, curl, sweeping, collisions.
export const SHEET = {
  halfWidth: 2.375, length: 42, hackY: 2.2, houseY: 37.5,
  houseRadii: [1.83, 1.22, 0.61, 0.15], stoneR: 0.145,
  hogY: 31.5, teeY: 37.5, backY: 39.6,
};
export const FRICTION = 1.08;          // m/s^2 on unswept ice
export const SWEPT_FRICTION = 0.72;    // sweeping polishes the path ahead
export const CURL = 0.055;             // lateral accel at full spin, grows as stone slows (~0.6 m of bend)

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, live: true, moving: false, trail: [] };
}
export function speed(s) { return Math.hypot(s.vx, s.vy); }
export function distToButton(s) { return Math.hypot(s.x, s.y - SHEET.houseY); }

// Weight (release speed) that carries a stone `distance` metres on this ice.
export function weightFor(distance, swept = false) {
  return Math.sqrt(2 * (swept ? SWEPT_FRICTION : FRICTION) * Math.max(0, distance));
}

export function stepStone(s, dt, sweeping) {
  const v = speed(s);
  if (v <= 0.001) { s.vx = s.vy = 0; s.moving = false; return; }
  const ux = s.vx / v, uy = s.vy / v;
  // Curl: the turning stone bites sideways, more as it slows; sweeping
  // straightens the line while it stretches the run.
  const curlAmt = s.spin * CURL * (1.6 - Math.min(1.2, v / 6)) * (sweeping ? 0.45 : 1);
  s.vx += -uy * curlAmt * dt;
  s.vy += ux * curlAmt * dt;
  const decel = (sweeping ? SWEPT_FRICTION : FRICTION) * dt;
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
// transfer almost all the weight, draws nudge and stay.
export function collide(stones, onHit) {
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (!a.live || !b.live) continue;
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

export function anyMoving(stones) { return stones.some(s => s.live && speed(s) > 0.03); }

// Standard scoring: only the team owning the shot stone scores, one per
// stone closer than the opponent's best, counting stones touching the house.
export function scoreEnd(stones) {
  const inHouse = stones.filter(s => s.live && distToButton(s) <= SHEET.houseRadii[0] + SHEET.stoneR)
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!inHouse.length) return { team: null, points: 0, shot: null };
  const winner = inHouse[0].team;
  const bestOther = inHouse.find(s => s.team !== winner);
  const limit = bestOther ? distToButton(bestOther) : Infinity;
  const points = inHouse.filter(s => s.team === winner && distToButton(s) < limit).length;
  return { team: winner, points, shot: inHouse[0] };
}
