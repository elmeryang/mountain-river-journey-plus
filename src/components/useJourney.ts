import { useEffect, useRef, useState } from 'react';
import { prepareCelebration } from '../audio/celebration';
import { duration, footfalls, type Table } from './travel';
import { playSteps, prepareStep } from '../audio/steps';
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

// The game can already have advanced to the next player while the last
// player's piece is still moving. Never infer the walker from the turn.
export function useFootsteps(table: Table | null, volume: number, moving: boolean) {
  const player = table?.players[table.currentPlayerIndex]?.pieceId;
  const move = table?.journey;
  const serial = move?.serial;
  const walker = move && table?.players[move.playerId]?.pieceId;
  const legs = move ? move.path.length - 1 : 0;
  const last = useRef(serial);
  useEffect(() => {
    if (volume && player) {
      void prepareStep(player);
      prepareCelebration();
    }
  }, [player, volume]);
  useEffect(() => {
    if (last.current === serial) return;
    last.current = serial;
    if (walker && volume) return playSteps(walker, moving ? footfalls(legs) : [.08], volume);
  }, [serial, walker, legs, moving, volume]);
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
