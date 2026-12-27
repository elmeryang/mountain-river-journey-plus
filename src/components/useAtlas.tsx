import { useEffect, useRef, useState, type RefObject } from 'react';
import { adjustAtlas, maxZoom, whole, type Point } from './atlas';
import { follow, inspectMap, type Shot, type View } from './camera';
import './atlas.css';

function between(points: Map<number, Point>) {
  const [a, b] = Array.from(points.values());
  if (!b) return { center: a!, span: 0 };
  return { center: { x: (a!.x+b.x)/2, y: (a!.y+b.y)/2 },
    span: Math.hypot(b.x-a!.x, b.y-a!.y) };
}

export function useAtlas(viewport: RefObject<HTMLDivElement | null>, enabled: boolean, choosingGo = false, focus?: View) {
  // Start each GO choice at 100%. A player can still zoom in to inspect
  // colors without changing a previously panned and zoomed TV map.
  const regular = useState(whole);
  const [ticketView, setTicketView] = useState(whole);
  const [view, setView] = choosingGo ? [ticketView, setTicketView] as const : regular;
  const dragged = useRef(false);
  const [inspection, setInspection] = useState<{shot: Shot; zoom: number}>();
  const latest = useRef(focus);
  const focusKey = focus && [focus.turnSerial, focus.currentPlayerIndex, focus.players[focus.currentPlayerIndex]?.cityId, focus.aim?.join()].join('/');
  useEffect(() => { latest.current = focus; }, [focus]);
  useEffect(() => {
    setInspection(undefined);
    if (focusKey) setView(whole);
  }, [focusKey, enabled, setView]);
  useEffect(() => {
    if (!choosingGo) setTicketView(whole);
  }, [choosingGo]);

  useEffect(() => {
    const el = viewport.current;
    if (!el || !enabled) {
      setView(whole);
      return;
    }
    const pointers = new Map<number, Point>();
    const change = (ratio: number, from: Point, to = from) => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      if (latest.current && el.classList.contains('live')) {
        const base = follow(latest.current, w/h);
        setInspection(old => {
          const shot = inspectMap(base, old?.shot ?? base, w, h, ratio, from, to);
          return { shot, zoom: base.height / shot.height };
        });
      } else {
        setView(current => adjustAtlas(current,w,h,ratio,from,to));
      }
    };
    const local = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      return { x: e.clientX-rect.left, y: e.clientY-rect.top };
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || pointers.size >= 2) return;
      dragged.current = pointers.size > 0;
      pointers.set(e.pointerId, local(e));
      // Keep a tap targeted to the city. A drag must not also select it.
      const target = e.target instanceof Element ? e.target : el;
      target.setPointerCapture?.(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const point = local(e);
      if (!dragged.current && Math.hypot(point.x-prev.x,point.y-prev.y) < 6) return;
      dragged.current = true;
      const before = between(pointers);
      pointers.set(e.pointerId, point);
      const after = between(pointers);
      const ratio = before.span > 4 ? after.span / before.span : 1;
      change(ratio, before.center, after.center);
    };
    const end = (e: PointerEvent) => { pointers.delete(e.pointerId); };
    const suppress = (e: MouseEvent) => {
      if (dragged.current && e.detail) { e.preventDefault(); e.stopPropagation(); }
    };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const origin = local(e);
      change(Math.exp(-Math.max(-180,Math.min(180,e.deltaY)) * .003),origin);
    };
    el.addEventListener('pointerdown',down);
    el.addEventListener('pointermove',move);
    el.addEventListener('pointerup',end);
    el.addEventListener('pointercancel',end);
    el.addEventListener('lostpointercapture',end);
    el.addEventListener('click',suppress,true);
    el.addEventListener('wheel',wheel,{passive:false});
    return () => {
      el.removeEventListener('pointerdown',down);
      el.removeEventListener('pointermove',move);
      el.removeEventListener('pointerup',end);
      el.removeEventListener('pointercancel',end);
      el.removeEventListener('lostpointercapture',end);
      el.removeEventListener('click',suppress,true);
      el.removeEventListener('wheel',wheel);
    };
  },[enabled,viewport,setView,focusKey]);

  function zoom(ratio: number) {
    const {clientWidth:w, clientHeight:h} = viewport.current!;
    setView(current => adjustAtlas(current,w,h,ratio,{x:w/2,y:h/2}));
  }
  const controls = enabled && !focus && <div className="map-zoom" role="group" aria-label="全图缩放">
    <button aria-label="缩小地图" disabled={view.zoom <= 1} onClick={() => zoom(1/1.4)}>−</button>
    <button className="map-reset" aria-label="复位地图" onClick={() => setView(whole)}>
      <b>{Math.round(view.zoom * 100)}%</b>
      <small>{view.zoom > 1 || view.x || view.y ? '复位' : '双指缩放'}</small>
    </button>
    <button aria-label="放大地图" disabled={view.zoom >= maxZoom} onClick={() => zoom(1.4)}>＋</button>
  </div>;
  return { atlas: enabled ? view : whole, controls, inspection: enabled && focus ? inspection : undefined };
}
