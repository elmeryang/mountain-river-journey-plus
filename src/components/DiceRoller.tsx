import { useEffect, useRef, useState } from 'react';
import { TICKETS } from '../data/tickets';
import type { DiceRoll } from '../game/types';
import { createDice, waitingFaces } from './diceScene';
import { TurnDie, TicketCube, type ThrowControl } from './TurnDie';
import { rollSound } from '../audio/RollSound';

// Keep a single transparent 3D layer above the board for the entire game.
export function DiceRoller({ dice, turn, volume, moving, ready }: {
  dice: DiceRoll | null; turn: number; volume: number; moving: boolean; ready?:ThrowControl;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createDice>>(undefined);
  const control = useRef<HTMLButtonElement>(null);
  const [fallback,setFallback]=useState(!window.WebGL2RenderingContext);
  const count = ready ? ready.single ? 1 : 2 : 0;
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
    const node = canvas.current;
    if (!node || (!a && !count) || fallback) return;
    const lost = () => setFallback(true);
    node.addEventListener('webglcontextlost',lost);
    let stop: (()=>void) | undefined;
    try {
      scene.current ??= createDice(node);
      const faces = a ? (b ? [a,b] : [a]) : waitingFaces.slice(0,count).map(order=>order[4]!);
      stop = scene.current.show(faces,!matchMedia('(prefers-reduced-motion: reduce)').matches,control.current ?? undefined);
      node.dataset.rendered = 'true';
    } catch {
      scene.current?.dispose();
      scene.current = undefined;
      setFallback(true);
    }
    return () => {
      stop?.();
      delete node.dataset.rendered;
      node.removeEventListener('webglcontextlost',lost);
    };
  }, [turn,a,b,count,fallback]);
  return <>
    <canvas className="dice-flight" ref={canvas} hidden={fallback || (!dice && !ready) || moving} aria-hidden="true" />
    {ready && <TurnDie {...ready} key={turn} buttonRef={control}/>}
    {fallback && dice && !moving && <div key={'roll'+turn} className="dice-backup" aria-hidden="true">
      {dice.faces.map((face,i)=><TicketCube key={i} index={i} result={face}/>)}
    </div>}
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
  // The CSS pair on a flat board needs the same time to land as the 3D pair.
  const rolling = !!dice && landed !== turn && !!window.matchMedia &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    if (!dice) { setLanded(-1); return; }
    if (!rolling) return;
    const timer = setTimeout(() => setLanded(turn), 1730);
    return () => clearTimeout(timer);
  },[!!dice,rolling,turn]);
  return rolling;
}
