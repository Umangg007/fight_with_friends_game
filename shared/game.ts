// Pure rules and physics. The Phase 5 server will import this same file.
export const CFG = { width: 1280, height: 720, ground: 600, hp: 100, gravity: 900,
  minPower: 300, maxPower: 1150, chargeMs: 1400, turnSeconds: 20, bodyDamage: 20, headDamage: 30 };
export const WALL = { x: 615, y: 440, w: 50, h: 160 };
export const PLAYERS = [{ name: 'Boy', x: 170 }, { name: 'Girl', x: 1110 }];
export type Side = 0 | 1;
export interface Point { x: number; y: number }
export interface Shot { path: Point[]; hit: 'head' | 'body' | 'wall' | 'miss'; damage: number }
export interface Match { turnId: number; turn: Side; hp: [number, number]; winner: Side | null }

export const newMatch = (): Match => ({ turnId: 1, turn: 0, hp: [CFG.hp, CFG.hp], winner: null });
export const launchPoint = (s: Side): Point => ({ x: PLAYERS[s].x + (s ? -30 : 30), y: CFG.ground - 100 });

// Fixed time step, so every machine computes the same path.
export function simulate(side: Side, angle: number, power: number): Shot {
  const a = Math.min(85, Math.max(5, angle)) * Math.PI / 180;
  const v = Math.min(CFG.maxPower, Math.max(CFG.minPower, power));
  const dt = 1 / 120, target = PLAYERS[side ? 0 : 1].x;
  let { x, y } = launchPoint(side);
  const vx = Math.cos(a) * v * (side ? -1 : 1);
  let vy = -Math.sin(a) * v;
  const path = [{ x, y }];
  for (;;) {
    vy += CFG.gravity * dt; x += vx * dt; y += vy * dt;
    path.push({ x, y });
    if (Math.hypot(x - target, y - (CFG.ground - 112)) < 34) return { path, hit: 'head', damage: CFG.headDamage };
    if (Math.abs(x - target) < 32 && y > CFG.ground - 88 && y < CFG.ground) return { path, hit: 'body', damage: CFG.bodyDamage };
    if (x > WALL.x - 10 && x < WALL.x + WALL.w + 10 && y > WALL.y - 10) return { path, hit: 'wall', damage: 0 };
    if (y >= CFG.ground || x < 0 || x > CFG.width) return { path, hit: 'miss', damage: 0 };
  }
}

export function resolve(m: Match, damage: number): Match {
  const other: Side = m.turn ? 0 : 1;
  const hp: [number, number] = [m.hp[0], m.hp[1]];
  hp[other] = Math.max(0, hp[other] - damage);
  return { turnId: m.turnId + 1, turn: other, hp, winner: hp[other] === 0 ? m.turn : null };
}

export type Level = 'easy' | 'medium' | 'hard';
// Computer player: find a shot that hits, then blur it according to difficulty.
export function aiShot(level: Level) {
  let best = { angle: 50, power: 900 };
  search: for (let angle = 45; angle <= 65; angle += 5)
    for (let power = 700; power <= CFG.maxPower; power += 10)
      if (simulate(1, angle, power).damage) { best = { angle, power }; break search; }
  const spread = { easy: 140, medium: 70, hard: 25 }[level];
  return { angle: best.angle, power: best.power + (Math.random() * 2 - 1) * spread };
}
