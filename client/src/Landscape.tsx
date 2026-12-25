import { useState } from 'react';

const mobile = '(pointer: coarse) and (max-width: 1180px)';

export async function enterLandscape() {
  if (!matchMedia(mobile).matches) return false;
  const orientation = screen.orientation as (ScreenOrientation & {
    lock?: (direction: 'landscape') => Promise<void>;
  }) | undefined;
  if (!orientation?.lock) return false;
  try {
    if (!document.fullscreenElement && document.fullscreenEnabled) {
      await document.documentElement.requestFullscreen();
    }
    await orientation.lock('landscape');
    return true;
  } catch {
    return false;
  }
}

export function LandscapePrompt() {
  const [manual, setManual] = useState(false);
  return <aside className="landscape-prompt" aria-label="Game orientation">
    <span role="status">{manual ? 'Turn your phone sideways to play in landscape.' : 'Best played sideways'}</span>
    {!manual && <button onClick={async () => setManual(!await enterLandscape())}>Play in landscape</button>}
  </aside>;
}
