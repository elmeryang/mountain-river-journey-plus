import { useEffect, useRef, useState } from 'react';
import { TICKETS } from '../data/tickets';
import type { DiceRoll } from '../game/types';
import type { createDice } from './diceScene';
import { rollSound } from '../audio/RollSound';

// Keep a single transparent 3D layer above the board for the entire game.
export function DiceRoller({ dice, turn, volume, moving }: {
  dice: DiceRoll | null; turn: number; volume: number; moving: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<ReturnType<typeof createDice>>();
  const lastRoll = useRef(-1);
  useEffect(() => {
    if (!window.WebGL2RenderingContext) return;
    let stopped = false;
    let resource: ReturnType<typeof createDice> | undefined;
    void import('./diceScene').then(({createDice}) => {
      if (stopped || !canvas.current) return;
      resource = createDice(canvas.current);
      setScene(resource);
    }).catch(() => { /* Keep the enamel result chips for non-WebGL browsers. */ });
    return () => { stopped = true; resource?.dispose(); };
  }, []);
  const a = dice?.faces[0], b = dice?.faces[1];
  useEffect(() => {
    if (!volume) rollSound.stop();
    if (!a || !b) { lastRoll.current = -1; return; }
    if (lastRoll.current === turn) return;
    lastRoll.current = turn;
    void rollSound.play(volume);
  }, [turn,a,b,volume]);
  useEffect(() => {
    if (!a || !b || !scene) return;
    scene.show([a,b],!matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [scene,turn,a,b]);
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
