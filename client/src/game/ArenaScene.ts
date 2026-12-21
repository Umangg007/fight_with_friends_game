import Phaser from 'phaser';
import { CFG, WALL, PLAYERS, Side, Shot, Match, Level, newMatch, launchPoint, simulate, resolve, aiShot } from '../../../shared/game';

import { sfx } from './sfx';

export type Mode = 'local' | 'practice' | 'cpu' | 'online';
export interface Hud { turn: Side; angle: number; power: number; time: number; winner: Side | null }

export class ArenaScene extends Phaser.Scene {
  private match = newMatch();
  private phase: 'aim' | 'charge' | 'flight' | 'over' = 'aim';
  private angle = 45; private charge = 0; private time_ = CFG.turnSeconds; private step = 0;
  private shot?: Shot; private ball!: Phaser.GameObjects.Ellipse;
  private guide!: Phaser.GameObjects.Graphics; private bars!: Phaser.GameObjects.Graphics;
  private arrow!: Phaser.GameObjects.Triangle;
  private people: Phaser.GameObjects.Container[] = []; private arms: Phaser.GameObjects.Rectangle[] = [];
  public mine: Side = 0; private locked = false; private ready = false;
  private next?: { m: Match; time: number; locked: boolean };
  constructor(private mode: Mode, private level: Level, private onHud: (h: Hud) => void,
    private send: (angle: number, power: number) => void) { super('arena'); }

  private human() {
    if (this.mode === 'online') return !this.locked && this.match.turn === this.mine;
    return this.mode !== 'cpu' || this.match.turn === 0;
  }

  sync(m: Match, time: number, locked: boolean) {
    this.next = { m, time, locked };
    if (this.ready && this.phase !== 'flight') this.apply();
  }

  private apply() {
    if (!this.next) return;
    const { m, time, locked } = this.next; this.next = undefined;
    const changed = m.turnId !== this.match.turnId;
    this.match = m; this.locked = locked; this.drawBars();
    if (m.winner !== null) { if (this.phase !== 'over') this.finish(); return; }
    if (changed || locked) { this.phase = 'aim'; this.charge = 0; }
    if (changed) this.angle = 45;
    this.time_ = time;
  }

  private finish() {
    const w = this.match.winner!, loser = w ? 0 : 1;
    this.phase = 'over'; sfx('win');
    this.tweens.add({ targets: this.people[w], y: CFG.ground - 40, duration: 300, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: this.people[loser], angle: loser ? 90 : -90, duration: 500 });
  }

  create() {
    const { width: W, ground: G } = CFG;
    this.cameras.main.setBackgroundColor('#8fd3f4');
    this.add.circle(1090, 110, 55, 0xffe27a);
    [[120, 100], [480, 160], [820, 80]].forEach(([x, y], i) => {
      const c = this.add.container(x, y, [this.add.ellipse(0, 0, 130, 46, 0xffffff),
        this.add.ellipse(-20, -18, 70, 52, 0xffffff), this.add.ellipse(30, -10, 60, 40, 0xffffff)]);
      this.tweens.add({ targets: c, x: x + 160, duration: 26000 + i * 7000, yoyo: true, repeat: -1 });
    });
    for (let i = 0; i < 5; i++) this.add.ellipse(i * 320, G, 520, 300 + (i % 2) * 90, 0x8ac98a);
    [330, 450, 830, 940].forEach((x, i) => {
      this.add.rectangle(x, G - 45, 80, 90, i % 2 ? 0xf6d7a7 : 0xfff1d0);
      this.add.triangle(x, G - 112, 0, 45, 50, 0, 100, 45, 0xc4553f);
      this.add.rectangle(x, G - 25, 24, 50, 0x7a4b32);
    });
    for (let x = 20; x < W; x += 42) this.add.rectangle(x, G - 18, 12, 36, 0xb98a5a);
    this.add.rectangle(W / 2, G - 25, W, 7, 0xb98a5a);
    this.add.rectangle(W / 2, G + 60, W, 120, 0x5f9e45);
    for (let y = 0; y < 4; y++) this.add.rectangle(WALL.x + WALL.w / 2, WALL.y + 20 + y * 40, WALL.w, 37, 0x9a8c85).setStrokeStyle(3, 0x5d514d);

    PLAYERS.forEach((p, i) => {
      const dir = i ? -1 : 1, shirt = i ? 0xe8588a : 0x3478c6, hair = i ? 0x8a3b1f : 0x33241c;
      const parts: Phaser.GameObjects.GameObject[] = [
        this.add.rectangle(-13, -20, 14, 40, 0x34405c), this.add.rectangle(13, -20, 14, 40, 0x34405c),
        this.add.rectangle(0, -63, 48, 52, shirt).setStrokeStyle(3, 0x2b2030),
        this.add.circle(-dir * 8, -118, 31, hair)];
      if (i) parts.push(this.add.ellipse(28, -104, 20, 48, hair));
      parts.push(this.add.circle(0, -112, 27, 0xffd2a8).setStrokeStyle(3, 0x2b2030),
        this.add.circle(dir * 7, -115, 4, 0x2b2030), this.add.circle(dir * 19, -115, 4, 0x2b2030),
        this.add.ellipse(dir * 12, -100, 14, 6, 0x9c3d3d), this.add.ellipse(0, -137, 48, 18, hair));
      const arm = this.add.rectangle(dir * 8, -76, 42, 12, 0xffd2a8).setOrigin(0, 0.5).setStrokeStyle(2, 0x2b2030);
      arm.rotation = i ? Math.PI - 1 : 1;
      this.arms.push(arm);
      const c = this.add.container(p.x, G, [...parts, arm]);
      this.people.push(c);
      this.tweens.add({ targets: c, scaleY: 1.025, duration: 700 + i * 90, yoyo: true, repeat: -1 });
    });

    this.guide = this.add.graphics(); this.bars = this.add.graphics();
    this.arrow = this.add.triangle(0, 0, 0, 0, 34, 0, 17, 26, 0xffc928).setStrokeStyle(3, 0x2b2030);
    this.tweens.add({ targets: this.arrow, scale: 1.25, duration: 450, yoyo: true, repeat: -1 });
    this.ball = this.add.ellipse(0, 0, 22, 22).setStrokeStyle(3, 0x2b2030).setVisible(false);
    this.drawBars();
    this.ready = true; this.apply();

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.phase !== 'aim' || !this.human()) return;
      this.phase = 'charge'; this.charge = 0; this.aim(p);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if ((this.phase === 'aim' || this.phase === 'charge') && this.human()) this.aim(p); });
    this.input.on('pointerup', () => this.release());
    this.input.on('pointerupoutside', () => this.release());
  }

  private aim(p: Phaser.Input.Pointer) {
    const o = launchPoint(this.match.turn), dx = (p.worldX - o.x) * (this.match.turn ? -1 : 1);
    this.angle = Phaser.Math.Clamp(Phaser.Math.RadToDeg(Math.atan2(o.y - p.worldY, dx)), 5, 85);
  }

  private power() { return CFG.minPower + (CFG.maxPower - CFG.minPower) * this.charge; }

  private release() {
    if (this.phase !== 'charge') return;
    if (this.mode !== 'online') return this.fire(this.angle, this.power());
    this.send(this.angle, this.power()); this.phase = 'aim'; this.charge = 0;
  }

  fire(angle: number, power: number) {
    if (this.phase === 'over') return;
    const side = this.match.turn; this.angle = angle; sfx('throw');
    this.shot = simulate(side, angle, power);
    this.phase = 'flight'; this.step = 0;
    this.ball.setFillStyle(side ? 0xa45ee5 : 0xff6b35).setDisplaySize(side ? 34 : 22, side ? 16 : 22).setVisible(true);
    this.tweens.add({ targets: this.arms[side], rotation: side ? Math.PI + 0.3 : -0.3, duration: 120, yoyo: true });
  }

  private impact() {
    const shot = this.shot!, end = shot.path[shot.path.length - 1], target: Side = this.match.turn ? 0 : 1;
    this.ball.setVisible(false);
    for (let i = 0; i < 12; i++) {
      const d = this.add.circle(end.x, end.y, 6, shot.damage ? 0xffc928 : 0xd9c3a0);
      this.tweens.add({ targets: d, x: end.x + Math.cos(i) * 60, y: end.y + Math.sin(i) * 60, alpha: 0, duration: 450, onComplete: () => d.destroy() });
    }
    const label = shot.damage ? `${shot.hit === 'head' ? 'Bonk! ' : ''}-${shot.damage}` : 'Miss';
    const t = this.add.text(end.x, end.y - 30, label, { fontFamily: 'Lilita One, sans-serif', fontSize: '40px', color: '#fff', stroke: '#2b2030', strokeThickness: 6 }).setOrigin(0.5);
    this.tweens.add({ targets: t, y: t.y - 60, alpha: 0, duration: 900, onComplete: () => t.destroy() });
    if (shot.damage) {
      sfx('hit');
      this.cameras.main.shake(180, 0.008);
      this.tweens.add({ targets: this.people[target], angle: target ? 14 : -14, duration: 110, yoyo: true });
    }
    if (this.mode === 'online') { this.phase = 'aim'; this.charge = 0; return this.apply(); }
    this.match = this.mode === 'practice' ? newMatch() : resolve(this.match, shot.damage);
    this.drawBars();
    if (this.match.winner === null) this.nextTurn(); else this.finish();
  }

  private nextTurn() {
    this.phase = 'aim'; this.angle = 45; this.charge = 0; this.time_ = CFG.turnSeconds;
    if (this.mode === 'cpu' && this.match.turn === 1) this.time.delayedCall(900, () => {
      const c = aiShot(this.level);
      if (this.phase === 'aim' && this.match.turn === 1) this.fire(c.angle, c.power);
    });
  }

  private drawBars() {
    this.bars.clear();
    PLAYERS.forEach((p, i) => {
      this.bars.fillStyle(0x2b2030).fillRoundedRect(p.x - 64, 410, 128, 20, 8);
      const w = 120 * this.match.hp[i] / CFG.hp;
      if (w) this.bars.fillStyle(w > 45 ? 0x55c45a : 0xe8483f).fillRect(p.x - 60, 414, w, 12);
    });
  }

  update(_: number, delta: number) {
    const side = this.match.turn;
    if (this.phase === 'charge') this.charge = Math.min(1, this.charge + delta / CFG.chargeMs);
    if (this.phase === 'aim' || this.phase === 'charge') {
      if (!this.locked && this.mode !== 'practice') this.time_ -= delta / 1000;
      if (this.time_ <= 0 && this.mode !== 'online') { this.match = resolve(this.match, 0); this.nextTurn(); }
    }
    if (this.phase === 'flight') {
      this.step += delta * 0.12; // 120 physics steps per second
      const path = this.shot!.path, i = Math.min(path.length - 1, Math.floor(this.step));
      this.ball.setPosition(path[i].x, path[i].y); this.ball.angle += delta * 0.6;
      if (i === path.length - 1) this.impact();
    }
    this.guide.clear();
    const aiming = this.phase === 'aim' || this.phase === 'charge';
    this.arrow.setVisible(aiming).setPosition(PLAYERS[this.match.turn].x, 380);
    if (aiming) {
      const o = launchPoint(this.match.turn), a = Phaser.Math.DegToRad(this.angle), d = this.match.turn ? -1 : 1;
      for (let i = 1; i <= 6; i++) this.guide.fillStyle(0xffffff).fillCircle(o.x + Math.cos(a) * d * i * 20, o.y - Math.sin(a) * i * 20, 6 - i * 0.6);
      this.arms[this.match.turn].rotation = d > 0 ? -a : Math.PI + a;
    }
    this.onHud({ turn: this.match.turn ?? side, angle: Math.round(this.angle), power: Math.round(this.charge * 100), time: Math.max(0, Math.ceil(this.time_)), winner: this.match.winner });
  }
}
