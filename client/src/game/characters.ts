import Phaser from 'phaser';

// Cartoon avatars of the two players, drawn at double size for sharp edges.
type C = CanvasRenderingContext2D;
const LINE = '#33202a';
// Draws an SVG-style path, then shades it from upper left to lower right.
function shape(c: C, d: string, color: string, line = true) {
  const p = new Path2D(d);
  c.fillStyle = color; c.fill(p);
  const g = c.createLinearGradient(60, 40, 190, 300);
  g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(40,0,20,.28)');
  c.fillStyle = g; c.fill(p);
  if (line) { c.strokeStyle = LINE; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(p); }
}
function stroke(c: C, d: string, color: string, width: number) {
  c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.stroke(new Path2D(d));
}
function dot(c: C, x: number, y: number, rx: number, ry: number, color: string) {
  c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();
}
function texture(s: Phaser.Scene, key: string, w: number, h: number, draw: (c: C) => void) {
  if (s.textures.exists(key)) return;
  const t = s.textures.createCanvas(key, w, h)!; draw(t.context); t.refresh();
}

function face(c: C, skin: string) {
  shape(c, 'M108 150 L108 180 Q120 190 132 180 L132 150 Z', skin);
  dot(c, 72, 116, 9, 13, skin); dot(c, 168, 116, 9, 13, skin);
  shape(c, 'M74 98 C74 40 166 40 166 98 C168 138 146 170 120 170 C94 170 72 138 74 98 Z', skin);
  for (const x of [100, 140]) {
    dot(c, x, 110, 11, 8, '#fff'); dot(c, x + 1, 111, 6, 7, '#3a2318'); dot(c, x - 1, 108, 2, 2, '#fff');
    stroke(c, `M${x - 12} 105 Q${x} 98 ${x + 12} 105`, LINE, 3);
    stroke(c, `M${x - 13} 93 Q${x} 86 ${x + 13} 92`, '#1d1412', 5);
    dot(c, x - 6, 130, 10, 5, '#e0605a40');
  }
  stroke(c, 'M122 113 Q126 128 118 133', '#9a5a3c', 3);
}

function girl(c: C) {
  const skin = '#c98d68', hair = '#211715';
  shape(c, 'M94 250 L86 322 L112 322 L120 265 L128 322 L154 322 L146 250 Z', '#343640');
  for (const x of [88, 130]) { c.strokeStyle = '#5a5c68'; c.strokeRect(x, 278, 22, 18); }
  dot(c, 98, 326, 18, 9, '#ece6da'); dot(c, 143, 326, 18, 9, '#ece6da');
  shape(c, 'M70 92 C66 20 174 20 170 92 L166 130 L74 130 Z', hair);
  face(c, skin);
  shape(c, 'M96 172 Q120 196 144 172 L176 184 Q184 210 170 218 L158 206 L156 262 Q120 272 84 262 L82 206 L70 218 Q56 210 64 184 Z', '#e81f5e');
  stroke(c, 'M120 190 L120 262', '#a80f40', 3);
  for (const y of [200, 222, 244]) dot(c, 120, y, 4, 5, '#191919');
  stroke(c, 'M106 172 Q120 188 134 172', '#b3142c', 3);
  shape(c, 'M76 100 C70 36 170 30 166 100 C150 64 130 60 118 62 C100 66 84 76 76 100 Z', hair);
  shape(c, 'M152 66 C190 88 176 132 184 168 C196 210 184 246 164 258 C150 232 164 204 156 176 C146 140 170 112 156 90 Z', hair);
  for (const d of ['M168 110 Q166 160 178 200', 'M176 160 Q184 210 168 244']) stroke(c, d, '#6b4a3c88', 3);
  stroke(c, 'M103 147 Q120 162 138 146 Q121 153 103 147', '#8e2f38', 4);
  stroke(c, 'M110 150 Q121 154 132 149', '#fff', 3);
  stroke(c, 'M127 128 a4 4 0 1 0 6 2', '#ffd873', 2); dot(c, 74, 128, 4, 4, '#ffd873');
}

function boy(c: C) {
  const skin = '#b87d5a', hair = '#141012', kurta = '#f4efdf';
  shape(c, 'M96 270 L92 322 L114 322 L120 285 L126 322 L148 322 L144 270 Z', '#f8f6ee');
  dot(c, 100, 327, 18, 9, '#8b4f2d'); dot(c, 142, 327, 18, 9, '#8b4f2d');
  face(c, skin);
  stroke(c, 'M104 162 Q120 172 136 162', '#2a1a14aa', 5);
  shape(c, 'M106 172 L134 172 L170 188 L164 228 L170 298 Q120 308 70 298 L76 228 L70 188 Z', kurta);
  c.save(); c.clip(new Path2D('M106 172 L134 172 L170 188 L164 228 L170 298 Q120 308 70 298 L76 228 L70 188 Z'));
  for (let x = -100; x < 340; x += 18) { stroke(c, `M${x} 170 l130 130`, '#c9b27a55', 1); stroke(c, `M${x} 300 l130 -130`, '#c9b27a55', 1); }
  for (let y = 196; y < 270; y += 24) for (let x = 84 + (y % 48 ? 12 : 0); x < 166; x += 28) {
    dot(c, x, y, 5, 4, '#4a3a38'); dot(c, x + 5, y + 2, 2, 4, '#4a3a38');
  }
  c.fillStyle = '#fffaf0'; c.fillRect(60, 274, 120, 40);
  for (let x = 76; x < 170; x += 16) { dot(c, x, 290, 5, 7, '#1f9a92'); dot(c, x + 8, 284, 4, 4, '#e8603c'); dot(c, x + 8, 298, 4, 4, '#2d5f9e'); }
  stroke(c, 'M60 274 L180 274', '#7a5a5a', 4); c.restore();
  stroke(c, 'M106 174 Q120 186 134 174', LINE, 3); stroke(c, 'M120 182 L120 232', '#b9a986', 3);
  for (const y of [192, 206, 220]) dot(c, 120, y, 3, 3, '#8d7b5c');
  shape(c, 'M74 100 C64 70 78 46 92 44 C98 18 140 8 160 24 C178 34 174 72 166 100 C160 76 156 70 148 68 C122 78 98 66 84 76 Z', hair);
  for (const d of ['M94 58 Q112 24 154 30', 'M100 66 Q126 42 162 48']) stroke(c, d, '#5a4a5288', 3);
  stroke(c, 'M101 143 Q112 135 120 141 Q128 135 139 143', hair, 6);
  stroke(c, 'M107 149 Q120 160 134 148', '#fff', 5); stroke(c, 'M106 149 Q120 164 135 148', '#7a302c', 2);
  c.strokeStyle = '#8f9298'; c.lineWidth = 3;
  for (const x of [82, 124]) { c.beginPath(); c.roundRect(x, 99, 34, 25, 8); c.stroke(); }
  stroke(c, 'M116 107 Q120 103 124 107 M82 106 L72 104 M158 106 L168 104', '#8f9298', 3);
}

export const drawAvatar = (c: C, side: 0 | 1) => (side ? girl : boy)(c);

export function makeFigure(s: Phaser.Scene, side: 0 | 1) {
  texture(s, `avatar${side}`, 240, 340, side ? girl : boy);
  texture(s, `avatarArm${side}`, 108, 40, c => {
    const skin = side ? '#c98d68' : '#b87d5a';
    if (side) {
      shape(c, 'M4 12 Q24 0 50 9 L50 31 Q24 40 4 28 Z', '#e81f5e');
      shape(c, 'M50 12 L88 14 L88 27 L50 29 Z', skin);
      c.fillStyle = '#25406b'; c.fillRect(76, 12, 9, 17);
    } else {
      shape(c, 'M4 10 Q30 3 82 11 L82 29 Q30 37 4 30 Z', '#f4efdf');
      for (const x of [24, 46, 66]) dot(c, x, 20, 4, 3, '#4a3a38');
      stroke(c, 'M84 13 L84 28', '#c9ccd2', 4);
    }
    shape(c, 'M86 12 Q106 9 104 22 Q102 32 86 28 Z', skin);
  });
  const body = s.add.image(0, 0, `avatar${side}`).setOrigin(0.5, 1).setScale(0.5);
  const arm = s.add.image(side ? -16 : 16, -73, `avatarArm${side}`).setOrigin(0.12, 0.5).setScale(0.5);
  arm.rotation = side ? Math.PI - 1 : 1;
  return { body, arm };
}
