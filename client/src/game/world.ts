import Phaser from 'phaser';

type C = CanvasRenderingContext2D;
function layer(s: Phaser.Scene, key: string, depth: number, draw: (c: C) => void) {
  if (!s.textures.exists(key)) { const t = s.textures.createCanvas(key, key === 'sky' ? 1700 : 2400, 720)!; draw(t.context); t.refresh(); }
  s.add.image(0, 0, key).setOrigin(0).setScrollFactor(depth, 1);
}
const box = (c: C, x: number, y: number, w: number, h: number, fill: string | CanvasGradient) => { c.fillStyle = fill; c.fillRect(x, y, w, h); };
const poly = (c: C, fill: string | CanvasGradient, p: number[]) => {
  c.fillStyle = fill; c.beginPath(); c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill();
};
const fade = (c: C, y0: number, y1: number, a: string, b: string) => {
  const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g;
};
const word = (c: C, t: string, x: number, y: number, size: number, color: string) => {
  c.fillStyle = color; c.font = `bold ${size}px serif`; c.textAlign = 'center'; c.fillText(t, x, y);
};
const sakura = (c: C, x: number, y: number) => {
  box(c, x - 9, y, 18, 600 - y, '#5b3b2e');
  for (let i = 0; i < 130; i++) {
    const a = i * 2.4, r = Math.sqrt(i) * 8;
    c.fillStyle = ['#ffc4d6', '#f79ab8', '#ffdbe6'][i % 3];
    c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.65, 13, 0, 7); c.fill();
  }
};

export function paintWorld(s: Phaser.Scene) {
  layer(s, 'sky', 0.2, c => {
    box(c, 0, 0, 1700, 720, fade(c, 0, 600, '#5f8fd0', '#ffd9b0'));
    poly(c, fade(c, 180, 560, '#6d7fb3', '#c3b4cf'), [300, 570, 590, 190, 690, 190, 980, 570]);
    poly(c, '#fff8f4', [590, 190, 690, 190, 743, 260, 700, 242, 672, 272, 640, 240, 605, 268, 575, 245, 537, 260]);
    for (let x = 0; x < 1700; x += 46) box(c, x, 520 - (x * 37) % 60, 40, 100, '#8a86a8');
  });
  layer(s, 'town', 1, c => {
    // School: three floors, clock tower, entrance and name gate
    box(c, 30, 290, 610, 280, fade(c, 290, 570, '#f4efe4', '#d5ccba'));
    box(c, 20, 276, 630, 16, '#6f7785');
    for (let x = 30; x < 640; x += 18) box(c, x, 258, 3, 18, '#6f7785');
    box(c, 26, 256, 618, 4, '#6f7785');
    for (const y of [308, 388, 468]) {
      box(c, 30, y + 62, 610, 8, '#b7ad9a');
      for (let x = 46; x < 620; x += 72) {
        box(c, x, y, 60, 52, '#46545f'); box(c, x + 3, y + 3, 54, 46, fade(c, y, y + 52, '#cdeaf8', '#5f8bae'));
        box(c, x + 29, y, 3, 52, '#eef'); box(c, x, y + 16, 60, 3, '#eef');
      }
    }
    box(c, 275, 170, 130, 400, fade(c, 170, 570, '#efe6d4', '#cdbfa6'));
    poly(c, '#8c4b3f', [260, 174, 340, 112, 420, 174]);
    c.fillStyle = '#fff'; c.strokeStyle = '#3a3f4a'; c.lineWidth = 5;
    c.beginPath(); c.arc(340, 218, 32, 0, 7); c.fill(); c.stroke();
    box(c, 338, 195, 4, 25, '#222'); box(c, 340, 216, 19, 4, '#222');
    for (const y of [285, 345]) for (const x of [293, 345]) box(c, x, y, 42, 40, '#5f8bae');
    box(c, 250, 455, 180, 18, '#8c4b3f'); box(c, 265, 473, 8, 97, '#666'); box(c, 408, 473, 8, 97, '#666');
    box(c, 286, 482, 108, 88, '#33424f'); box(c, 338, 482, 4, 88, '#cde');
    word(c, '桜丘高等学校', 340, 440, 24, '#2b2f3a');
    for (let x = 0; x < 690; x += 22) box(c, x, 535, 4, 40, '#343a46');
    box(c, 0, 540, 690, 5, '#343a46');
    for (const x of [96, 560]) { box(c, x, 495, 42, 80, '#9a948a'); box(c, x - 4, 488, 50, 10, '#7d776e'); }
    word(c, '校', 117, 535, 24, '#222'); word(c, '門', 581, 535, 24, '#222');
    sakura(c, 705, 390);
    // Street between the two sides
    for (const x of [860, 1520]) sakura(c, x, 450);
    for (const x of [1030, 1370]) { box(c, x, 390, 8, 180, '#3a3f4a'); box(c, x - 14, 368, 36, 30, '#ffe7a3'); }
    box(c, 1080, 350, 14, 220, '#c9402f'); box(c, 1306, 350, 14, 220, '#c9402f');
    box(c, 1055, 340, 290, 18, '#c9402f'); box(c, 1070, 378, 260, 10, '#c9402f');
    c.save(); c.translate(1100, 0);
    // Japanese cafe
    box(c, 880, 330, 380, 270, fade(c, 330, 600, '#7a4e36', '#3f281d'));
    poly(c, '#2f3542', [845, 345, 910, 255, 1230, 255, 1295, 345]);
    for (let x = 870; x < 1280; x += 24) box(c, x, 300, 5, 45, '#48506180');
    box(c, 980, 265, 180, 46, '#e9d7b4'); word(c, '喫茶 さくら', 1070, 298, 28, '#3a2418');
    for (const x of [900, 1150]) {
      box(c, x, 420, 90, 110, fade(c, 420, 530, '#ffe7a3', '#e8a14f'));
      for (let i = 0; i <= 90; i += 30) box(c, x + i - 2, 420, 4, 110, '#4a2e20');
    }
    for (let i = 0; i < 4; i++) { box(c, 1005 + i * 33, 420, 30, 75, '#283a6b'); word(c, 'カフェ'[i] ?? '♨', 1020 + i * 33, 465, 22, '#fff'); }
    for (const x of [875, 960, 1180, 1260]) {
      c.fillStyle = '#e0453a'; c.beginPath(); c.ellipse(x, 385, 17, 25, 0, 0, 7); c.fill();
      box(c, x - 9, 357, 18, 6, '#222'); box(c, x - 9, 408, 18, 6, '#222');
    }
    sakura(c, 855, 420);
    c.restore();
  });
  layer(s, 'ground', 1, c => {
    box(c, 0, 565, 2400, 155, fade(c, 565, 720, '#b9aa98', '#6e6259'));
    c.strokeStyle = '#ffffff40'; c.lineWidth = 2;
    for (let x = -200; x <= 2600; x += 110) { c.beginPath(); c.moveTo(x, 565); c.lineTo(x + (x - 1200) * 0.25, 720); c.stroke(); }
    for (const y of [578, 598, 628, 670]) box(c, 0, y, 2400, 2, '#ffffff40');
  });
  for (let i = 0; i < 24; i++) {
    const p = s.add.ellipse((i * 211) % 1280, -20, 10, 6, 0xffc4d6).setDepth(5).setScrollFactor(0);
    s.tweens.add({ targets: p, x: p.x - 180, y: 740, angle: 540, duration: 7000 + (i % 7) * 900, delay: i * 400, repeat: -1 });
  }
}
