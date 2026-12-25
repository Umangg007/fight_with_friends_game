import Phaser from 'phaser';
import { CFG, WALL, PLAYERS, Side, Shot, Match, Level, Power, newMatch, launchPoint, resolve, aiShot, attack } from '../../../shared/game';

import { createFloatingBubbleTrigger } from './speech';
import type { FloatingBubbleTrigger } from '../../../shared/chat';
import { sfx } from './sfx';
import { paintWorld } from './world';
import { makeFigure } from './characters';

export type Mode = 'local' | 'practice' | 'cpu' | 'online';
export interface Hud { turn: Side; angle: number; power: number; time: number; winner: Side | null; kind: Power; used: Power[]; hp: [number, number] }

export class ArenaScene extends Phaser.Scene {
  onTriggerFloatingBubble?: FloatingBubbleTrigger;
  private match = newMatch();
  private phase: 'aim' | 'charge' | 'flight' | 'over' = 'aim';
  private angle = 45; private charge = 0; private time_ = CFG.turnSeconds; private step = 0;
  private shots: Shot[] = []; private color = 0; private balls: { ball: Phaser.GameObjects.Container; shadow: Phaser.GameObjects.Ellipse; done: boolean }[] = [];
  private kind: Power = 'none'; private damage = 0; private hold = 0; private fired: Power = 'none';
  private guide!: Phaser.GameObjects.Graphics; private bars!: Phaser.GameObjects.Graphics;
  private arrow!: Phaser.GameObjects.Triangle;
  private people: Phaser.GameObjects.Container[] = []; private arms: Phaser.GameObjects.Image[] = [];
  public mine: Side = 0; private locked = false; private ready = false;
  private next?: { m: Match; time: number; locked: boolean };
  constructor(private mode: Mode, private level: Level, private onHud: (h: Hud) => void,
    private send: (angle: number, power: number, kind: Power) => void) { super('arena'); }

  private human() {
    if (this.mode === 'online') return !this.locked && this.match.turn === this.mine;
    return this.mode !== 'cpu' || this.match.turn === 0;
  }

  sync(m: Match | null | undefined, time: number, locked: boolean) {
    const incoming = (m ?? {}) as Partial<Match>;
    const hp: [number, number] = Array.isArray(incoming.hp)
      ? [Number(incoming.hp[0] ?? CFG.hp), Number(incoming.hp[1] ?? CFG.hp)]
      : [CFG.hp, CFG.hp];
    const used: [Power[], Power[]] = [
      Array.isArray(incoming.used?.[0]) ? [...incoming.used[0]] : [],
      Array.isArray(incoming.used?.[1]) ? [...incoming.used[1]] : [],
    ];
    const normalized: Match = {
      turnId: Number.isFinite(incoming.turnId) ? incoming.turnId! : 1,
      turn: incoming.turn === 0 || incoming.turn === 1 ? incoming.turn : 0,
      hp,
      winner: incoming.winner === 0 || incoming.winner === 1 ? incoming.winner : null,
      used,
    };
    this.next = { m: normalized, time, locked };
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
    const G = CFG.ground;
    this.cameras.main.setBounds(0, 0, CFG.world, CFG.height);
    paintWorld(this);
    for (let y = 0; y < 4; y++) {
      this.add.rectangle(WALL.x + WALL.w / 2, WALL.y + 20 + y * 40, WALL.w, 37, 0x9a8c85).setStrokeStyle(3, 0x5d514d);
      this.add.rectangle(WALL.x + WALL.w + 7, WALL.y + 26 + y * 40, 14, 37, 0x6b605a);
    }
    PLAYERS.forEach(p => this.add.ellipse(p.x, G + 2, 100, 22, 0x000000, 0.3));

    PLAYERS.forEach((p, i) => {
      const { body, arm } = makeFigure(this, i as Side);
      this.arms.push(arm);
      const c = this.add.container(p.x, G, [body, arm]);
      this.people.push(c);
      this.tweens.add({ targets: c, scaleY: 1.025, duration: 700 + i * 90, yoyo: true, repeat: -1 });
    });

    this.guide = this.add.graphics(); this.bars = this.add.graphics();
    this.arrow = this.add.triangle(0, 0, 0, 0, 34, 0, 17, 26, 0xffc928).setStrokeStyle(3, 0x2b2030);
    this.tweens.add({ targets: this.arrow, scale: 1.25, duration: 450, yoyo: true, repeat: -1 });
    this.drawBars();
    this.onTriggerFloatingBubble = createFloatingBubbleTrigger(this);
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

  choose(kind: Power) {
    if (this.phase !== 'aim' || !this.human() || this.match.used[this.match.turn].includes(kind)) return;
    this.kind = this.kind === kind ? 'none' : kind; sfx('click');
    if (this.kind === 'heal') { this.phase = 'charge'; this.release(); }
  }

  private release() {
    if (this.phase !== 'charge') return;
    const kind = this.kind; this.kind = 'none';
    if (this.mode !== 'online') return this.fire(this.angle, this.power(), kind);
    this.send(this.angle, this.power(), kind); this.phase = 'aim'; this.charge = 0;
  }

  fire(angle: number, power: number, kind: Power) {
    if (this.phase === 'over') return;
    const side = this.match.turn, a = attack(side, angle, power, kind);
    this.angle = angle; this.shots = a.shots; this.damage = a.damage; this.kind = 'none';
    this.phase = 'flight'; this.step = 0; this.fired = kind; sfx('throw');
    const color = kind === 'mega' ? 0xff3b30 : kind === 'pierce' ? 0x35d0ff : side ? 0xa45ee5 : 0xff9f1c;
    this.balls = a.shots.map(() => ({ done: false,
      shadow: this.add.ellipse(0, CFG.ground + 4, 26, 8, 0x000000, 0.3),
      ball: this.item(side) }));
    this.color = color;
    if (kind === 'heal') this.popup(PLAYERS[side].x, 440, '+25');
    else {
      this.tweens.add({ targets: this.arms[side], rotation: side ? Math.PI + 0.3 : -0.3, duration: 120, yoyo: true });
    }
  }

  private item(side: Side) {
    const o = (x: number, y: number, w: number, h: number, c: number) => this.add.ellipse(x, y, w, h, c).setStrokeStyle(2, 0x2b2030);
    const parts = side
      ? [o(-10, -17, 13, 13, 0xb5773f), o(10, -17, 13, 13, 0xb5773f), o(-13, 5, 11, 18, 0xb5773f), o(13, 5, 11, 18, 0xb5773f),
        o(-8, 18, 13, 13, 0xb5773f), o(8, 18, 13, 13, 0xb5773f), o(0, 6, 24, 26, 0xc98a4b), o(0, -10, 24, 22, 0xc98a4b),
        o(0, -6, 11, 9, 0xf0d2a8), o(-5, -13, 4, 4, 0x2b2030), o(5, -13, 4, 4, 0x2b2030), o(0, 8, 12, 12, 0xf0d2a8)]
      : [this.add.rectangle(0, 6, 18, 30, 0x3fa66b).setStrokeStyle(2, 0x2b2030), o(0, -9, 18, 12, 0x3fa66b),
        this.add.rectangle(0, -19, 8, 16, 0x3fa66b).setStrokeStyle(2, 0x2b2030), this.add.rectangle(0, -29, 10, 6, 0xe8483f),
        this.add.rectangle(0, 8, 18, 12, 0xfff1d0), this.add.rectangle(-5, 4, 3, 22, 0xffffff, 0.6)];
    return this.add.container(-99, -99, parts);
  }

  private popup(x: number, y: number, label: string) {
    const t = this.add.text(x, y, label, { fontFamily: 'Lilita One, sans-serif', fontSize: '40px', color: '#fff', stroke: '#2b2030', strokeThickness: 6 }).setOrigin(0.5);
    this.tweens.add({ targets: t, y: y - 60, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  }

  private hitFx(shot: Shot) {
    const end = shot.path[shot.path.length - 1], target: Side = this.match.turn ? 0 : 1;
    for (let i = 0; i < 14; i++) {
      const d = this.add.circle(end.x, end.y, 7, shot.damage ? 0xffc928 : 0xd9c3a0);
      this.tweens.add({ targets: d, x: end.x + Math.cos(i) * 80, y: end.y + Math.sin(i) * 80, alpha: 0, scale: 0.2, duration: 500, onComplete: () => d.destroy() });
    }
    this.popup(end.x, end.y - 30, shot.damage ? `${shot.hit === 'head' ? 'Bonk! ' : ''}-${shot.damage}` : 'Miss');
    if (!shot.damage) return;
    sfx('hit'); this.cameras.main.shake(180, 0.01);
    this.tweens.add({ targets: this.people[target], angle: target ? 14 : -14, duration: 110, yoyo: true });
  }

  private fly(delta: number) {
    this.step += delta * 0.12;
    this.balls.forEach((b, n) => {
      const path = this.shots[n].path, i = Math.min(path.length - 1, Math.floor(this.step)), p = path[i];
      if (b.done) return;
      const depth = 1 + Math.sin(Math.PI * i / path.length) * 0.7; // grows at the top of the arc
      b.ball.setPosition(p.x, p.y).setScale(depth * (this.fired === 'mega' ? 1.7 : 1.2));
      b.shadow.setPosition(p.x, CFG.ground + 4).setScale(1 / depth);
      if (n === Math.floor(this.balls.length / 2)) this.cameras.main.centerOn(p.x, 360);
      const dot = this.add.circle(p.x, p.y, 6 * depth, this.color, 0.4);
      this.tweens.add({ targets: dot, alpha: 0, scale: 0.1, duration: 250, onComplete: () => dot.destroy() });
      if (i === path.length - 1) { b.done = true; b.ball.destroy(); b.shadow.destroy(); this.hitFx(this.shots[n]); }
    });
    if (this.balls.every(b => b.done) && (this.shots.length || this.step > 100)) this.impact();
  }

  private impact() {
    this.hold = 1000; // stay on the hit before moving to the next player
    if (this.mode === 'online') { this.phase = 'aim'; this.charge = 0; return this.apply(); }
    this.match = this.mode === 'practice' ? newMatch() : resolve(this.match, this.damage, this.fired);
    this.drawBars();
    if (this.match.winner === null) this.nextTurn(); else this.finish();
  }

  private nextTurn() {
    this.phase = 'aim'; this.angle = 45; this.charge = 0; this.time_ = CFG.turnSeconds;
    if (this.mode === 'cpu' && this.match.turn === 1) this.time.delayedCall(2000, () => {
      const c = aiShot(this.level);
      if (this.phase === 'aim' && this.match.turn === 1) this.fire(c.angle, c.power, 'none');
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
    if (this.phase === 'flight') this.fly(delta);
    this.hold -= delta;
    if (this.phase !== 'flight' && this.hold <= 0) {
      const focus = this.phase === 'over' ? this.match.winner! : this.match.turn, cam = this.cameras.main;
      cam.scrollX = Phaser.Math.Linear(cam.scrollX, Phaser.Math.Clamp(PLAYERS[focus].x - CFG.width / 2, 0, CFG.world - CFG.width), 0.08);
    }
    this.guide.clear();
    const aiming = this.phase === 'aim' || this.phase === 'charge';
    this.arrow.setVisible(aiming).setPosition(PLAYERS[this.match.turn].x, 380);
    if (aiming) {
      const o = launchPoint(this.match.turn), a = Phaser.Math.DegToRad(this.angle), d = this.match.turn ? -1 : 1;
      for (let i = 1; i <= 6; i++) this.guide.fillStyle(0xffffff).fillCircle(o.x + Math.cos(a) * d * i * 20, o.y - Math.sin(a) * i * 20, 6 - i * 0.6);
      this.arms[this.match.turn].rotation = d > 0 ? -a : Math.PI + a;
    }
    this.onHud({ turn: this.match.turn ?? side, angle: Math.round(this.angle), power: Math.round(this.charge * 100), time: Math.max(0, Math.ceil(this.time_)), winner: this.match.winner, kind: this.kind, used: this.match.used[this.match.turn], hp: this.match.hp });
  }
}
