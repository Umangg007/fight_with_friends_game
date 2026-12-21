import Phaser from 'phaser';

type C = CanvasRenderingContext2D;
function layer(s: Phaser.Scene, key: string, depth: number, draw: (c: C) => void) {
  if (!s.textures.exists(key)) { const t = s.textures.createCanvas(key, 1280, 720)!; draw(t.context); t.refresh(); }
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
    box(c, 0, 0, 1280, 720, fade(c, 0, 600, '#5f8fd0', '#ffd9b0'));
    poly(c, fade(c, 180, 560, '#6d7fb3', '#c3b4cf'), [300, 570, 590, 190, 690, 190, 980, 570]);
    poly(c, '#fff8f4', [590, 190, 690, 190, 743, 260, 700, 242, 672, 272, 640, 240, 605, 268, 575, 245, 537, 260]);
    for (let x = 0; x < 1280; x += 46) box(c, x, 520 - (x * 37) % 60, 40, 100, '#8a86a8');
  });
  layer(s, 'town', 0.7, c => {
    // School
    box(c, 20, 270, 390, 330, fade(c, 270, 600, '#fbf1dc', '#d9c7a6'));
    box(c, 10, 255, 410, 20, '#8d5a4a'); box(c, 165, 180, 100, 90, '#f3e6cb');
    poly(c, '#8d5a4a', [150, 182, 215, 135, 280, 182]);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(215, 220, 26, 0, 7); c.fill();
    box(c, 213, 202, 4, 20, '#333'); box(c, 215, 218, 14, 4, '#333');
    for (let y = 295; y < 470; y += 62) for (let x = 40; x < 390; x += 60) {
      box(c, x, y, 44, 42, fade(c, y, y + 42, '#bfe3f5', '#5d86a8')); box(c, x + 21, y, 3, 42, '#fff');
    }
    box(c, 150, 480, 130, 30, '#3d4a63'); word(c, '桜丘学校', 215, 503, 22, '#fff');
    box(c, 180, 515, 70, 85, '#4b362c'); sakura(c, 425, 390);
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
  });
  layer(s, 'ground', 1, c => {
    box(c, 0, 565, 1280, 155, fade(c, 565, 720, '#b9aa98', '#6e6259'));
    c.strokeStyle = '#ffffff40'; c.lineWidth = 2;
    for (let x = -1280; x <= 2560; x += 110) { c.beginPath(); c.moveTo(640 + (x - 640) * 0.55, 565); c.lineTo(x, 720); c.stroke(); }
    for (const y of [578, 598, 628, 670]) box(c, 0, y, 1280, 2, '#ffffff40');
  });
  for (let i = 0; i < 24; i++) {
    const p = s.add.ellipse((i * 211) % 1280, -20, 10, 6, 0xffc4d6).setDepth(5);
    s.tweens.add({ targets: p, x: p.x - 180, y: 740, angle: 540, duration: 7000 + (i % 7) * 900, delay: i * 400, repeat: -1 });
  }
}
