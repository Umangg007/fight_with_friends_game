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
const circle = (c: C, x: number, y: number, r: number, color: string) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const arch = (c: C, x: number, y: number, w: number, h: number, color: string) => {
  box(c, x, y + w / 2, w, h - w / 2, color);
  c.beginPath(); c.moveTo(x, y + w / 2); c.quadraticCurveTo(x, y + w / 8, x + w / 2, y - 6); c.quadraticCurveTo(x + w, y + w / 8, x + w, y + w / 2); c.fill();
};
const dome = (c: C, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r, r * 1.15, 0, Math.PI, 0); c.fill(); box(c, x - 2, y - r * 1.15 - 16, 4, 18, color);
};
const tree = (c: C, x: number, y: number) => {
  box(c, x - 12, y, 24, 580 - y, '#6b4630');
  for (let i = 0; i < 90; i++) circle(c, x + Math.cos(i * 2.4) * Math.sqrt(i) * 11, y + Math.sin(i * 2.4) * Math.sqrt(i) * 7, 17, ['#235f37', '#2f7d46', '#3f9653'][i % 3]);
  for (let i = 0; i < 90; i += 2) circle(c, x - 6 + Math.cos(i * 2.4) * Math.sqrt(i) * 10, y - 8 + Math.sin(i * 2.4) * Math.sqrt(i) * 6, 8, 'rgba(210,240,120,.2)');
};
const grain = (c: C, x: number, y: number, w: number, h: number, n: number) => {
  for (let i = 0; i < 14; i++) { // rain streaks and stains
    const sx = x + Math.random() * w, sw = 6 + Math.random() * 16, g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(60,40,30,.16)'); g.addColorStop(1, 'rgba(60,40,30,0)'); c.fillStyle = g; c.fillRect(sx, y, sw, h);
  }
  for (let i = 0; i < n; i++) { // plaster grain
    c.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.1)';
    c.fillRect(x + Math.random() * w, y + Math.random() * h, 2, 2);
  }
};
const dim = (c: C, x: number, y: number, w: number, h: number) => { // soft shadow under eaves
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(20,10,10,.4)'); g.addColorStop(1, 'rgba(20,10,10,0)');
  c.fillStyle = g; c.fillRect(x, y, w, h);
};
const garland = (c: C, x0: number, x1: number, y: number) => {
  for (let x = x0; x <= x1; x += 11) circle(c, x, y + Math.abs(Math.sin((x - x0) / 30)) * 16, 6, x % 2 ? '#ff9d1c' : '#ffcf2e');
};

export function paintWorld(s: Phaser.Scene) {
  layer(s, 'sky', 0.2, c => {
    box(c, 0, 0, 1700, 720, fade(c, 0, 580, '#4f8fd6', '#ffcf8f'));
    const glow = c.createRadialGradient(820, 170, 20, 820, 170, 420);
    glow.addColorStop(0, 'rgba(255,240,180,.9)'); glow.addColorStop(1, 'rgba(255,220,150,0)'); box(c, 0, 0, 1700, 720, glow);
    circle(c, 820, 170, 52, '#fffbe0');
    c.filter = 'blur(2px)'; // distant skyline is slightly out of focus
    for (let x = 40; x < 1700; x += 190) {
      box(c, x, 470, 110, 120, '#b48a9c'); dome(c, x + 55, 470, 42, '#b48a9c');
      box(c, x + 130, 420, 16, 170, '#a67f95'); dome(c, x + 138, 420, 13, '#a67f95');
    }
    c.filter = 'none';
    [['#e5484d', 260, 110], ['#2fb36b', 560, 190], ['#f5a524', 1080, 100], ['#7b5cd6', 1420, 180]].forEach(([color, x, y]) => {
      const a = x as number, b = y as number;
      poly(c, color as string, [a, b - 28, a + 22, b, a, b + 28, a - 22, b]);
      c.strokeStyle = '#ffffff99'; c.beginPath(); c.moveTo(a, b + 28); c.quadraticCurveTo(a - 30, b + 90, a + 10, b + 150); c.stroke();
    });
    box(c, 0, 380, 1700, 220, fade(c, 380, 600, 'rgba(255,215,170,0)', 'rgba(255,215,170,.55)')); // horizon haze
  });
  layer(s, 'town', 1, c => {
    // School with arched verandah and the national flag
    box(c, 30, 290, 610, 290, fade(c, 290, 580, '#f6c667', '#dd9c45')); grain(c, 30, 290, 610, 290, 3000); dim(c, 30, 292, 610, 36);
    box(c, 18, 272, 634, 20, '#a8452f');
    for (let x = 40; x < 640; x += 40) dome(c, x + 10, 272, 11, '#a8452f');
    for (let x = 48; x < 610; x += 72) { arch(c, x, 318, 52, 70, '#7a3b2a'); box(c, x + 8, 340, 36, 46, '#8ec3dd'); arch(c, x, 455, 56, 125, '#6e3526'); }
    box(c, 30, 405, 610, 14, '#fff1d6');
    // Name board on the roof, clear of windows and garlands
    box(c, 190, 232, 10, 42, '#4a4a4a'); box(c, 480, 232, 10, 42, '#4a4a4a');
    box(c, 120, 140, 440, 100, '#e0b04a'); box(c, 128, 148, 424, 84, '#1b3f6b');
    word(c, 'आदर्श विद्यालय', 340, 196, 46, '#fff6d8');
    c.fillStyle = '#ffd27a'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('ADARSH VIDYALAYA', 340, 224);
    box(c, 86, 90, 5, 184, '#555');
    ['#ff9933', '#ffffff', '#138808'].forEach((color, i) => box(c, 91, 95 + i * 18, 82, 18, color));
    c.strokeStyle = '#000080'; c.lineWidth = 2; c.beginPath(); c.arc(132, 122, 7, 0, 7); c.stroke();
    garland(c, 40, 630, 420);
    // Street: trees, gateway and an auto rickshaw
    tree(c, 730, 360); tree(c, 1640, 370);
    box(c, 990, 300, 420, 280, fade(c, 300, 580, '#e59a72', '#b8674a')); grain(c, 990, 300, 420, 280, 2200);
    for (const x of [1020, 1200, 1380]) { box(c, x - 26, 272, 52, 28, '#c9785a'); dome(c, x, 272, 30, '#f3d9b5'); }
    arch(c, 1125, 350, 150, 230, '#ffd9a8'); for (const x of [1025, 1315]) arch(c, x, 390, 60, 190, '#8a4430');
    garland(c, 990, 1405, 316);
    poly(c, '#f4c20d', [805, 500, 835, 455, 920, 455, 950, 520, 950, 550, 805, 550]);
    box(c, 805, 520, 145, 34, '#1c7c45'); box(c, 842, 465, 34, 50, '#2d3142'); box(c, 884, 465, 34, 50, '#2d3142');
    for (const x of [835, 925]) { circle(c, x, 556, 19, '#222'); circle(c, x, 556, 7, '#bbb'); }
    // Chai cafe
    box(c, 1960, 300, 410, 280, fade(c, 300, 580, '#2f8f9d', '#1d5f6b')); grain(c, 1960, 300, 410, 280, 2200);
    box(c, 1985, 222, 360, 90, '#d9a441'); box(c, 1992, 229, 346, 76, '#8e1f2f');
    c.fillStyle = '#ffe9a8'; c.font = 'italic bold 50px Georgia, serif'; c.textAlign = 'center'; c.fillText('Musafir Cafe', 2165, 275);
    word(c, 'मुसाफ़िर कैफ़े', 2165, 298, 20, '#ffd27a');
    for (let i = 0; i < 11; i++) {
      const x = 1935 + i * 42;
      poly(c, i % 2 ? '#fff4dc' : '#e5484d', [x + 8, 320, x + 50, 320, x + 42, 375, x, 375]); circle(c, x + 21, 375, 21, i % 2 ? '#fff4dc' : '#e5484d');
    }
    for (const x of [1985, 2255]) { box(c, x, 420, 90, 100, '#ffe3a1'); box(c, x + 43, 420, 4, 100, '#6b3b22'); box(c, x, 468, 90, 4, '#6b3b22'); }
    arch(c, 2120, 420, 90, 160, '#4a2a1c');
    box(c, 1975, 525, 130, 14, '#7a4a2b'); box(c, 1985, 539, 10, 41, '#5a341d'); box(c, 2085, 539, 10, 41, '#5a341d');
    circle(c, 2015, 510, 18, '#c9ccd2'); poly(c, '#c9ccd2', [2028, 506, 2052, 494, 2030, 516]);
    for (let x = 2050; x < 2100; x += 18) box(c, x, 508, 10, 17, '#d98c4a');
    garland(c, 1960, 2370, 398); tree(c, 1900, 400);
  });
  layer(s, 'ground', 1, c => {
    box(c, 0, 565, 2400, 155, fade(c, 565, 720, '#c99a72', '#8a5f45'));
    c.strokeStyle = '#ffffff40'; c.lineWidth = 2;
    for (let x = -200; x <= 2600; x += 110) { c.beginPath(); c.moveTo(x, 565); c.lineTo(x + (x - 1200) * 0.25, 720); c.stroke(); }
    for (const y of [578, 598, 628, 670]) box(c, 0, y, 2400, 2, '#ffffff40');
    grain(c, 0, 565, 2400, 155, 7000); dim(c, 0, 565, 2400, 26);
    c.fillStyle = 'rgba(30,15,5,.22)';
    for (const x of [790, 1700, 1960]) { c.beginPath(); c.ellipse(x, 592, 150, 14, 0, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(255,230,170,.1)'; for (const x of [400, 1200, 2000]) { c.beginPath(); c.ellipse(x, 640, 220, 26, 0, 0, 7); c.fill(); }
  });
  if (!s.textures.exists('light')) {
    const t = s.textures.createCanvas('light', 1280, 720)!, c = t.context, g = c.createRadialGradient(640, 330, 280, 640, 360, 800);
    g.addColorStop(0, 'rgba(255,190,110,0)'); g.addColorStop(1, 'rgba(25,8,40,.5)'); c.fillStyle = g; c.fillRect(0, 0, 1280, 720); t.refresh();
  }
  s.add.image(0, 0, 'light').setOrigin(0).setScrollFactor(0).setDepth(6); // warm light and vignette
  for (let i = 0; i < 24; i++) {
    const p = s.add.ellipse((i * 211) % 1280, -20, 10, 6, 0xffb020).setDepth(5).setScrollFactor(0);
    s.tweens.add({ targets: p, x: p.x - 180, y: 740, angle: 540, duration: 7000 + (i % 7) * 900, delay: i * 400, repeat: -1 });
  }
}
