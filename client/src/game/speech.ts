import Phaser from 'phaser';
import { PLAYERS } from '../../../shared/game';
import type { FloatingBubbleTrigger } from '../../../shared/chat';

// Coordinates are in world space, so the speech follows the battlefield camera.
export function createFloatingBubbleTrigger(scene: Phaser.Scene): FloatingBubbleTrigger {
  const current = new Map<number, Phaser.GameObjects.Container>();
  return (side, content, type) => {
    current.get(side)?.destroy();
    const label = scene.add.text(0, 0, content, {
      fontFamily: 'Fredoka, "Segoe UI Emoji", sans-serif', fontSize: type === 'emote' ? '40px' : '23px',
      color: '#211f1c', align: 'center', wordWrap: { width: 240, useAdvancedWrap: true }
    }).setOrigin(.5, 1);
    const w = label.width + 28, h = label.height + 18;
    label.y = -15;
    const ink = scene.add.graphics();
    ink.fillStyle(0x1f1f1f).fillRoundedRect(-w / 2 + 2, -h - 5, w, h, 14);
    ink.fillStyle(side === 0 ? 0xffe5ae : 0xffe2d7).lineStyle(3, 0x1f1f1f);
    ink.fillRoundedRect(-w / 2, -h - 8, w, h, 14).strokeRoundedRect(-w / 2, -h - 8, w, h, 14);
    ink.fillTriangle(-7,-9,1,2,10,-9).lineBetween(-7,-9,1,2).lineBetween(1,2,10,-9);
    const bubble = scene.add.container(PLAYERS[side].x, 372, [ink,label]).setDepth(20);
    current.set(side,bubble);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    bubble.setScale(reduced ? 1 : .7);
    scene.tweens.add({ targets: bubble, scale: 1, duration: reduced ? 0 : 230, ease: 'Back.Out' });
    scene.tweens.add({ targets: bubble, alpha: 0, delay: 2750, duration: 250, onComplete: () => {
      if (current.get(side) === bubble) current.delete(side);
      bubble.destroy();
    } });
    bubble.once('destroy', () => scene.tweens.killTweensOf(bubble));
  };
}
