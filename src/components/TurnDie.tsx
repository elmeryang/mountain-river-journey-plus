import { useEffect, useRef, type Ref } from 'react';
import { rollSound } from '../audio/RollSound';
import { faceOrder, impactMs, waitingFaces } from './diceScene';
import { TICKETS } from '../data/tickets';
import type { DieFace } from '../game/types';
import './turnDie.css';

function knock(volume:number) {
  const ctx=rollSound.output;
  if (!volume || ctx?.state!=='running' || !ctx.createOscillator) return;
  const t=ctx.currentTime;
  for(const [pitch,end,level,duration] of [[270,93,.62,.24],[960,465,.2,.054]] as const) {
    const tone=ctx.createOscillator(),gain=ctx.createGain();
    tone.frequency.setValueAtTime(pitch,t);
    tone.frequency.exponentialRampToValueAtTime(end,t+duration*.28);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(level*volume,t+.003);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    tone.connect(gain);
    gain.connect(ctx.destination);
    tone.start(t);
    tone.stop(t+duration);
  }
}

// Also used for the lesson and as a lightweight fallback without WebGL.
export function TicketCube({index, result}:{index:number;result?:DieFace}) {
  return <span className="ticket-cube" aria-hidden="true">
    {(result ? faceOrder(result) : waitingFaces[index]!).map((face,i)=>{
      const paint = face==='go' ? {hex:'#15534b',ink:'#fff0cb',label:'GO'} : TICKETS[face];
      return <i key={i}><b style={{backgroundColor:paint.hex,color:paint.ink}}>{paint.label}</b></i>;
    })}
  </span>;
}

export interface ThrowControl {
  onRoll:()=>void;
  volume:number;
  single?:boolean;
}

export function TurnDie({onRoll,volume,single,buttonRef}:ThrowControl & {buttonRef?:Ref<HTMLButtonElement>}) {
  const lastTap=useRef(-Infinity);
  const currentVolume=useRef(volume);
  useEffect(()=>{currentVolume.current=volume;},[volume]);
  useEffect(()=>{
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer=window.setTimeout(()=>knock(currentVolume.current), reduced?0:impactMs);
    return ()=>window.clearTimeout(timer);
  },[]);
  return <button ref={buttonRef} type="button" className="turn-die" aria-label="掷骰" onClick={()=>{
    const now=performance.now();
    if(now-lastTap.current<900) return;
    lastTap.current=now;
    onRoll();
  }}>
    {waitingFaces.slice(0,single?1:2).map((_,i)=>
      <span className="turn-die-body" key={i} aria-hidden="true"><TicketCube index={i}/></span>)}
    <span className="turn-die-hand" aria-hidden="true">
      <svg className="turn-die-tap" viewBox="0 0 64 68">
        <g stroke="#5d3117" strokeLinejoin="round" strokeLinecap="round" strokeWidth="3">
          <path fill="#fff8df" d="M23 53L5 29Q3 18 12 22L21 31V8C21 1 32 1 32 8V23C33 17 42 18 42 24C44 20 51 21 52 27C56 24 61 27 61 33Q61 47 53 53Z"/>
          <path fill="#f9ae38" d="M22 52H54Q58 52 58 57V62H19V57Q19 52 22 52Z"/>
        </g>
      </svg>
    </span>
  </button>;
}
