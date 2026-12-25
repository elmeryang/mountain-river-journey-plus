import { useEffect, useRef, useState } from 'react';
import { TICKETS } from '../data/tickets';
import type { DiceRoll } from '../game/types';
import { createDice } from './diceScene';
import { rollSound } from '../audio/RollSound';

// Keep a single transparent 3D layer above the board for the entire game.
export function DiceRoller({ dice, turn, volume, moving }: {
  dice: DiceRoll | null; turn: number; volume: number; moving: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createDice>>(undefined);
  const lastRoll = useRef(-1);
  useEffect(() => () => {
    scene.current?.dispose();
    scene.current = undefined;
  }, []);
  const a = dice?.faces[0], b = dice?.faces[1];
  useEffect(() => {
    if (!volume) rollSound.stop();
    if (!a) { lastRoll.current = -1; return; }
    if (lastRoll.current === turn) return;
    lastRoll.current = turn;
    void rollSound.play(volume);
  }, [turn,a,b,volume]);
  useEffect(() => {
    if (!a || !canvas.current || !window.WebGL2RenderingContext) return;
    try {
      // Let the board acquire its graphics context before the first roll.
      scene.current ??= createDice(canvas.current);
      scene.current.show(b ? [a,b] : [a],!matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch {
      scene.current?.dispose();
      scene.current = undefined;
    }
  }, [turn,a,b]);
  return <>
    <canvas className="dice-flight" ref={canvas} hidden={!dice || moving} aria-hidden="true" />
    {dice && !moving && <div className="rolled" role="status" aria-label="骰子" key={turn}>
      {dice.faces.map((face,i) => {
        const color = dice.chosen[i] ?? face;
        return <b key={i} style={color === 'go' ? {} : { background: TICKETS[color].hex, color:TICKETS[color].ink }}>
          {color === 'go' ? 'GO' : TICKETS[color].label + '票'}
        </b>;
      })}
    </div>}
  </>;
}

// Do not advance the turn or cover the dice with GO choices before landing.
export function useRoll(dice: DiceRoll | null, turn: number) {
  const [landed, setLanded] = useState(-1);
  const rolling = !!dice && landed !== turn && !!window.WebGL2RenderingContext &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (!dice) { setLanded(-1); return; }
    if (!rolling) return;
    const timer = setTimeout(() => setLanded(turn), 1730);
    return () => clearTimeout(timer);
  },[!!dice,rolling,turn]);
  return rolling;
}
