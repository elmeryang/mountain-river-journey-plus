import { useEffect, useState } from 'react';
import { duration } from './travel';
import type { Journey } from '../game/types';

export function useJourney(move?: Journey | null) {
  const serial = move?.serial;
  const [done, setDone] = useState(serial);
  const delay = move ? duration(move) : 0;
  const moving = !!move && serial !== done && !!window.WebGL2RenderingContext &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (!moving) {
      setDone(serial);
      return;
    }
    const timer = window.setTimeout(() => setDone(serial), delay);
    return () => clearTimeout(timer);
  }, [moving, serial, delay]);
  return moving;
}

// Keep the HUD and public cards on the moving player's turn until the
// figurine lands. The map receives the new state immediately.
export function useSettled<T>(value: T, moving: boolean) {
  const [previous, setPrevious] = useState(value);
  useEffect(() => {
    if (!moving) setPrevious(value);
  }, [value, moving]);
  return moving ? previous : value;
}
