// The CPU skip: reads the melting house and picks a draw onto the island,
// a guard, a freeze, or a take-out that shoves your stone into the water.
import { SHEET, distToButton, weightFor, weightToIsland } from './physics.js';

export function planShot(stones, stonesLeft, hasHammer, rand, meltR = SHEET.houseRadii[0]) {
  // Drowned stones are wrecks, not targets. Only island stones can score.
  const afloat = s => s.live && !s.drowned;
  const mine = stones.filter(s => afloat(s) && s.team === 'cpu').sort((a, b) => distToButton(a) - distToButton(b));
  const theirs = stones.filter(s => afloat(s) && s.team === 'you').sort((a, b) => distToButton(a) - distToButton(b));
  const onIsland = s => distToButton(s) <= meltR + SHEET.stoneR;
  const shot = [...mine, ...theirs].filter(onIsland).sort((a, b) => distToButton(a) - distToButton(b))[0];
  const lastStone = stonesLeft === 1;
  let kind = 'draw', targetX = 0, targetY = SHEET.houseY, extra = 0;

  if (shot && shot.team === 'you' && (lastStone || rand() < 0.72)) {
    // Hit weight: knock it off the island and let the meltwater finish it.
    kind = 'take-out'; targetX = shot.x; targetY = shot.y; extra = 3.4;
  } else if (shot && shot.team === 'cpu' && distToButton(shot) < meltR * 0.7 && stonesLeft > 2) {
    kind = 'guard'; targetX = shot.x * 0.7; targetY = SHEET.houseY - 3.1;
  } else if (theirs.length && onIsland(theirs[0]) && rand() < 0.5) {
    kind = 'freeze'; targetX = theirs[0].x; targetY = theirs[0].y - 0.34;
  } else {
    // Draw onto what is left of the island — the later the end, the
    // smaller the target and the more water to punch through.
    kind = 'draw';
    targetX = (rand() - 0.5) * meltR * 0.9;
    targetY = SHEET.houseY + (rand() - 0.5) * meltR * 0.8;
    if (!hasHammer && stonesLeft <= 2 && !mine.some(onIsland))
      targetX = (rand() < 0.5 ? -1 : 1) * meltR * 0.45;
  }
  // Aim off for the curl: release wide, let the turn bring it back.
  const spin = targetX >= 0 ? -1 : 1;
  const aimX = targetX - spin * 0.55;
  const distance = targetY - SHEET.hackY + extra;
  const err = (rand() - 0.5) * 0.028;              // human-ish release error
  const weightErr = 1 + (rand() - 0.5) * 0.035;
  // Island shots need extra weight for the meltwater crossing; guards stop
  // on dry ice in front of the house and do not.
  const base = kind === 'guard' ? weightFor(distance) : weightToIsland(distance, meltR);
  return {
    kind,
    angle: Math.atan2(aimX, targetY - SHEET.hackY) + err,
    speed: base * weightErr,
    spin,
    call: { 'take-out': 'CPU calls the take-out — into the water!',
            guard: 'CPU puts up a guard.',
            freeze: 'CPU freezes to your stone.',
            draw: meltR < 1 ? 'CPU draws for the shrinking island…' : 'CPU draws to the house.' }[kind],
  };
}
