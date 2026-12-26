import { useEffect, useState } from 'react';

type WebKitDocument = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
type WebKitRoot = HTMLElement & { webkitRequestFullscreen?: () => void };

function inFullscreen() {
  return !!(document.fullscreenElement || (document as WebKitDocument).webkitFullscreenElement);
}

const handheld = () => window.matchMedia?.('(pointer: coarse)')?.matches;
async function landscape() {
  const orientation = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
  if (handheld()) {
    try { await orientation?.lock?.('landscape'); }
    catch { /* Rotation remains under the player's control. */ }
  }
}

export function useGameScreen(display = false) {
  const [native, setNative] = useState(inFullscreen);
  const [compact, setCompact] = useState(false);
  const [notice, setNotice] = useState(false);
  const [installed] = useState(() => !!(navigator as Navigator & {standalone?:boolean}).standalone ||
    !!window.matchMedia?.('(display-mode: standalone), (display-mode: fullscreen)')?.matches);
  useEffect(() => {
    const sync = () => {
      setNative(inFullscreen());
      setCompact(false);
      setNotice(false);
    };
    document.addEventListener('fullscreenchange',sync);
    document.addEventListener('webkitfullscreenchange',sync);
    return () => {
      document.removeEventListener('fullscreenchange',sync);
      document.removeEventListener('webkitfullscreenchange',sync);
    };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(false), 6300);
    return () => clearTimeout(timer);
  }, [notice]);

  async function enter(automatic = false) {
    if (inFullscreen()) return;
    if (installed) return landscape();
    if (automatic && !handheld()) return;
    const root = document.documentElement as WebKitRoot;
    try {
      // Call directly in the pointer handler, before audio or other promises.
      if (document.fullscreenEnabled !== false && typeof root.requestFullscreen === 'function') {
        await root.requestFullscreen({ navigationUI: 'hide' });
      } else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
      else throw Error('unsupported');
      setNative(inFullscreen());
      await landscape();
    } catch {
      if (!automatic) {
        if (!display) setCompact(true);
        setNotice(true);
      }
    }
  }

  async function toggle() {
    if (compact) { setCompact(false); setNotice(false); return; }
    if (!inFullscreen()) return enter();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else (document as WebKitDocument).webkitExitFullscreen?.();
    } catch { /* The browser can also exit via its own controls. */ }
    setNative(inFullscreen());
  }

  const active = compact || native;
  const label = native ? '退出全屏' : compact ? '恢复菜单' : '全屏';
  return {
    enter, compact, installed, native,
    button: !installed && <button className="screen-switch tool" type="button" aria-label={label}
      title={label} aria-pressed={active} onClick={() => void toggle()}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={active ? 'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5' : 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6'} />
      </svg>
      {native ? '还原' : compact ? '菜单' : '全屏'}
    </button>,
    hint: notice && <div className="screen-hint" role="status">
      浏览器未允许全屏。可在 iPhone 或 iPad 的 Safari 分享菜单选「添加到主屏幕」，选「作为网页 App 打开」，下局从图标启动。
      <button onClick={() => setNotice(false)} aria-label="关闭全屏说明">×</button>
    </div>,
  };
}
