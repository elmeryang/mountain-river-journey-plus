import { useEffect, useRef, useState } from 'react';
import { TICKETS } from '../data/tickets';
import type { DiceRoll, DieFace } from '../game/types';
import type { createDice } from './diceScene';
import './dice.css';

interface Props {
  dice: DiceRoll | null;
  canRoll: boolean;
  onRoll: () => void;
}

const waiting: [DieFace, DieFace] = ['red', 'go'];

export function DiceRoller({ dice, canRoll, onRoll }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<ReturnType<typeof createDice>>();
  const faces = dice?.faces ?? waiting;
  useEffect(() => {
    if (!window.WebGL2RenderingContext) return;
    let mounted = true;
    const surface = canvas.current!;
    const fallback = () => setScene(undefined);
    surface.addEventListener('webglcontextlost', fallback);
    let resource: ReturnType<typeof createDice> | undefined;
    void import('./diceScene').then(({ createDice }) => {
      if (!mounted || !canvas.current) return;
      resource = createDice(canvas.current);
      setScene(resource);
    }).catch(() => { /* An HTML pair stays visible if WebGL is unavailable. */ });
    return () => {
      mounted = false;
      surface.removeEventListener('webglcontextlost', fallback);
      resource?.dispose();
    };
  }, []);
  const [left, right] = faces;
  const rolled = faces !== waiting;
  useEffect(() => {
    scene?.show([left, right], rolled && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [scene, left, right, rolled]);

  return (
    <section className="dice" aria-label="骰子">
      <div className="dice-pair">
        <canvas ref={canvas} aria-hidden="true" hidden={!scene} />
        {!scene && faces.map((face, i) => (
          <span key={i} aria-hidden="true">
            <b style={face === 'go' ? {} : { background: TICKETS[face].hex, color: TICKETS[face].ink }}>
              {face === 'go' ? 'GO' : TICKETS[face].label}
            </b>
          </span>
        ))}
      </div>
      {canRoll ? <button className="primary" onClick={onRoll}>掷骰</button> : (
        <div aria-live="polite">
          {faces.map((face, i) => {
            const color = dice?.chosen[i];
            return <div key={i}>{face === 'go' ? color ? 'GO → ' + TICKETS[color].label : 'GO' : TICKETS[face].label + '票'}</div>;
          })}
        </div>
      )}
    </section>
  );
}
