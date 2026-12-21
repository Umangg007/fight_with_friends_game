import Phaser from 'phaser';

// Original figures, shaded with a light from the upper left to look rounded.
type C = CanvasRenderingContext2D;
function ball(c: C, x: number, y: number, rx: number, ry: number, color: string) {
  c.save(); c.translate(x, y); c.scale(rx, ry);
  c.beginPath(); c.arc(0, 0, 1, 0, 7);
  c.fillStyle = color; c.fill();
  const g = c.createRadialGradient(-0.35, -0.4, 0.05, 0, 0, 1.05);
  g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
  c.fillStyle = g; c.fill(); c.restore();
}
function texture(s: Phaser.Scene, key: string, w: number, h: number, draw: (c: C) => void) {
  if (s.textures.exists(key)) return;
  const t = s.textures.createCanvas(key, w, h)!; draw(t.context); t.refresh();
}

export function makeFigure(s: Phaser.Scene, side: 0 | 1) {
  const skin = side ? '#d99a6c' : '#f3c092', top = side ? '#7b56c9' : '#2f9e6e';
  const legs = side ? '#3d6fa8' : '#6d7480', shoe = side ? '#f2c14e' : '#ef6c35', hair = side ? '#1f2a4d' : '#a8481f';
  texture(s, `body${side}`, 120, 170, c => {
    for (const x of [46, 74]) { ball(c, x, 138, 11, 27, legs); ball(c, x + 4, 162, 16, 8, shoe); }
    ball(c, 60, 102, 28, 32, top);
    ball(c, 60, 78, 17, 8, side ? '#f2c14e' : '#247a55');
    if (side) ball(c, 60, 56, 37, 38, hair); // bob haircut behind the face
    ball(c, 60, 56, 29, 29, skin);
    if (side) { ball(c, 58, 31, 31, 14, hair); ball(c, 60, 35, 30, 4, '#f2c14e'); }
    else for (let i = 0; i < 6; i++) ball(c, 34 + i * 10, 33 - (i % 2) * 8, 10, 15, hair);
    for (const x of [62, 77]) { ball(c, x, 55, 4, 6, '#2b2030'); ball(c, x - 1, 53, 1.5, 1.5, '#fff'); }
    ball(c, 72, 70, 8, 4, '#a8434a'); ball(c, 52, 66, 5, 3, '#e8808088');
  });
  texture(s, `arm${side}`, 56, 22, c => { ball(c, 22, 11, 21, 9, top); ball(c, 45, 11, 10, 10, skin); });
  const body = s.add.image(0, 0, `body${side}`).setOrigin(0.5, 1).setFlipX(side === 1);
  const arm = s.add.image(side ? -8 : 8, -76, `arm${side}`).setOrigin(0.12, 0.5);
  arm.rotation = side ? Math.PI - 1 : 1;
  return { body, arm };
}
