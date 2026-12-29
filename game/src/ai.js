// The CPU skip: reads the house and picks a draw, guard, freeze or take-out.
import { SHEET, distToButton, weightFor } from './physics.js';

export function planShot(stones, stonesLeft, hasHammer, rand) {
  // Frozen guards block the line but are not shot stones to take out.
  const mine = stones.filter(s => s.live && !s.frozen && s.team === 'cpu').sort((a, b) => distToButton(a) - distToButton(b));
  const theirs = stones.filter(s => s.live && !s.frozen && s.team === 'you').sort((a, b) => distToButton(a) - distToButton(b));
  const shot = [...mine, ...theirs].sort((a, b) => distToButton(a) - distToButton(b))[0];
  const lastStone = stonesLeft === 1;
  let kind = 'draw', targetX = 0, targetY = SHEET.houseY, extra = 0;

  if (shot && shot.team === 'you' && distToButton(shot) < 1.5 && (lastStone || rand() < 0.72)) {
    kind = 'take-out'; targetX = shot.x; targetY = shot.y; extra = 3.4; // hit weight
  } else if (shot && shot.team === 'cpu' && distToButton(shot) < 0.8 && stonesLeft > 2) {
    kind = 'guard'; targetX = shot.x * 0.7; targetY = SHEET.houseY - 3.1;
  } else if (theirs.length && distToButton(theirs[0]) < 1.0 && rand() < 0.5) {
    kind = 'freeze'; targetX = theirs[0].x; targetY = theirs[0].y - 0.34;
  } else if (!hasHammer && stonesLeft <= 2 && mine.length === 0) {
    kind = 'draw'; targetX = (rand() < 0.5 ? -0.55 : 0.55); targetY = SHEET.houseY + 0.25;
  } else {
    kind = 'draw'; targetX = (rand() - 0.5) * 0.9; targetY = SHEET.houseY + (rand() - 0.5) * 0.7;
  }
  // Aim off for the curl: release wide, let the turn bring it back.
  const spin = targetX >= 0 ? -1 : 1;
  const aimX = targetX - spin * 0.55;
  const distance = targetY - SHEET.hackY + extra;
  const err = (rand() - 0.5) * 0.028;              // human-ish release error
  const weightErr = 1 + (rand() - 0.5) * 0.035;
  return {
    kind,
    angle: Math.atan2(aimX, targetY - SHEET.hackY) + err,
    speed: weightFor(distance) * weightErr,
    spin,
    call: { 'take-out': 'CPU calls the take-out!', guard: 'CPU puts up a guard.',
            freeze: 'CPU freezes to your stone.', draw: 'CPU draws to the house.' }[kind],
  };
}
