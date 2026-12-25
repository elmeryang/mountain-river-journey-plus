import { useEffect, useReducer, useRef, useState } from 'react';
import { tableScene } from './tableScene';
import type { View } from './camera';

const messages = {
  unsupported: '浏览器未提供 WebGL 2',
  texture: '地图贴图加载失败',
  pieces: '棋子贴图加载失败',
  lost: '3D 画面中断',
  graphics: '无法启动 3D 图形加速',
};

type Failure = keyof typeof messages;
const delays = [1000, 3000];

function loadImage(name: string, attempt: number) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    const finish = (loaded: boolean) => {
      clearTimeout(timeout);
      image.onload = image.onerror = null;
      if (loaded) resolve(image);
      else reject(new Error(name + '.webp'));
    };
    const timeout = window.setTimeout(() => finish(false), 12000);
    image.onload = () => finish(true);
    image.onerror = () => finish(false);
    image.src = import.meta.env.BASE_URL + 'art/' + name + '.webp' + (attempt ? '?retry=' + attempt : '');
  });
}

// Only the canvas is replaced. The phone, projection link and selected route
// live above this hook and can keep advancing during a graphics outage.
export function useBoardScene(view: View) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof tableScene>>(undefined);
  const latest = useRef(view);
  const [attempt, restart] = useReducer((n: number) => n + 1, 0);
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState<Failure>();
  const failures = useRef(0);
  const light = useRef(false);
  const art = useRef(new Map<string, HTMLImageElement>());

  useEffect(() => {
    latest.current = view;
    scene.current?.update(view);
  }, [view]);

  useEffect(() => {
    const surface = canvas.current!;
    if (!window.WebGL2RenderingContext) {
      setFailure('unsupported');
      return;
    }
    let stopped = false;
    let failed = false;
    let timer: number | undefined;
    const retryIfNeeded = () => {
      if (failed && !document.hidden && !stopped) restart();
    };
    const fail = (reason: Failure, error?: unknown) => {
      if (stopped || failed) return;
      failed = true;
      clearTimeout(timer);
      if (reason === 'graphics' || reason === 'lost') light.current = true;
      console.warn('[山河地图]', messages[reason], error ?? '');
      scene.current?.dispose();
      scene.current = undefined;
      setReady(false);
      setFailure(reason);
      const delay = delays[failures.current++];
      if (delay !== undefined) timer = window.setTimeout(retryIfNeeded, delay);
    };
    const lost = (event: Event) => {
      event.preventDefault();
      fail('lost');
    };
    surface.addEventListener('webglcontextlost', lost);
    surface.addEventListener('webglcontextrestored', retryIfNeeded);
    document.addEventListener('visibilitychange', retryIfNeeded);
    window.addEventListener('online', retryIfNeeded);

    const texture = async (name: string) => {
      const cached = art.current.get(name);
      if (cached) return cached;
      const image = await loadImage(name, attempt);
      if (!stopped) art.current.set(name, image);
      return image;
    };
    void Promise.all([texture('atlas'), texture('land'), texture('travelers')]).then(
      ([atlas, land, travelers]) => {
        if (stopped || failed) return;
        try {
          scene.current = tableScene(surface, atlas, land, travelers, latest.current, light.current);
          setFailure(undefined);
          setReady(true);
          // A repeatedly lost context must not start an unbounded rebuild loop.
          timer = window.setTimeout(() => { failures.current = 0; }, 20000);
        } catch (error) { fail('graphics', error); }
      },
      error => fail(error?.message === 'travelers.webp' ? 'pieces' : 'texture', error),
    );
    return () => {
      stopped = true;
      clearTimeout(timer);
      surface.removeEventListener('webglcontextlost', lost);
      surface.removeEventListener('webglcontextrestored', retryIfNeeded);
      document.removeEventListener('visibilitychange', retryIfNeeded);
      window.removeEventListener('online', retryIfNeeded);
      scene.current?.dispose();
      scene.current = undefined;
    };
  }, [attempt]);

  const retry = () => {
    failures.current = 0;
    setFailure(undefined);
    restart();
  };
  return { canvas, attempt, ready, message: failure && messages[failure], retry };
}
