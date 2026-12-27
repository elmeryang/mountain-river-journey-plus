import { useEffect, useId, useRef } from 'react';
import { rollSound } from '../audio/RollSound';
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

function EnamelDie() {
  const id=useId();
  const paint=(name:string)=>'url(#'+id+name+')';
  return <svg className="turn-die-body" viewBox="0 0 240 240">
    <defs>
      <linearGradient id={id+'ivory'} x2=".2" y2="1"><stop stopColor="#fffff8"/><stop offset=".77" stopColor="#ffedbe"/><stop offset="1" stopColor="#e7b05d"/></linearGradient>
      <linearGradient id={id+'shade'} x2=".84" y2=".6"><stop stopColor="#f6ce81"/><stop offset=".7" stopColor="#c7843e"/><stop offset="1" stopColor="#975221"/></linearGradient>
      <linearGradient id={id+'gold'} x2=".5" y2="1"><stop stopColor="#fffad4"/><stop offset=".48" stopColor="#ffc654"/><stop offset=".7" stopColor="#bc6519"/><stop offset="1" stopColor="#ffed97"/></linearGradient>
      <linearGradient id={id+'jade'} x2=".3" y2="1"><stop stopColor="#43ae8d"/><stop offset=".46" stopColor="#126359"/><stop offset="1" stopColor="#072e32"/></linearGradient>
      <radialGradient id={id+'red'} cy=".78"><stop stopColor="#fa632f"/><stop offset="1" stopColor="#aa1f12"/></radialGradient>
      <radialGradient id={id+'blue'} cy=".78"><stop stopColor="#4b9fda"/><stop offset="1" stopColor="#123a76"/></radialGradient>
    </defs>
    <path d="M13 82Q13 66 25 57L79 18Q91 9 107 14L211 49Q226 54 226 70V158Q226 175 214 184L160 223Q148 232 132 227L28 192Q13 187 13 171Z" fill={paint('shade')} stroke="#733713" strokeWidth="4"/>
    <path d="M14 81Q14 70 31 75L127 107Q145 113 145 128V212Q145 230 130 225L30 191Q14 185 14 169Z" fill={paint('ivory')}/>
    <path d="M23 60L80 19Q92 10 107 15L212 50Q224 54 213 62L157 102Q146 110 130 105L25 70Q15 67 23 60Z" fill="#fff9e4" stroke="#fffbec" strokeWidth="4"/>
    <path d="M145 130V211M160 102L211 65M27 73L124 105" stroke="#fff8cd" strokeWidth="4" strokeLinecap="round" opacity=".76"/>
    <g transform="matrix(1.32 .45 -.81 .58 94 8)" fill={paint('red')} stroke="#ffe2a1" strokeWidth="2">
      <circle cx="26" cy="26" r="10"/><circle cx="26" cy="74" r="10"/><circle cx="74" cy="26" r="10"/><circle cx="74" cy="74" r="10"/>
    </g>
    <g transform="matrix(.81 -.58 0 1.22 145 111)" fill={paint('blue')} stroke="#f7c467" strokeWidth="2">
      <circle cx="28" cy="28" r="10"/><circle cx="50" cy="50" r="10"/><circle cx="72" cy="72" r="10"/>
    </g>
    <g transform="matrix(1.29 .44 0 1.22 14 68)">
      <circle cx="50" cy="50" r="40" fill={paint('gold')} stroke="#884920" strokeWidth="2"/>
      <circle cx="50" cy="50" r="35" fill={paint('jade')} stroke="#ac7225" strokeWidth="1.5"/>
      <path d="M21 42C24 21 51 9 72 28Q40 23 21 42" fill="#e6fff6" opacity=".51"/>
      <text x="50" y="61" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="900" fontSize="33" fill="#fff2bc" stroke="#04382d" strokeWidth="2" paintOrder="stroke">GO</text>
    </g>
  </svg>;
}

export function TurnDie({onRoll,volume}:{onRoll:()=>void;volume:number}) {
  const lastTap=useRef(-Infinity);
  const currentVolume=useRef(volume);
  useEffect(()=>{currentVolume.current=volume;},[volume]);
  useEffect(()=>{
    const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer=window.setTimeout(()=>knock(currentVolume.current), reduced?0:380);
    return ()=>window.clearTimeout(timer);
  },[]);
  return <button type="button" className="turn-die" aria-label="掷骰" onClick={()=>{
    const now=performance.now();
    if(now-lastTap.current<900) return;
    lastTap.current=now;
    onRoll();
  }}>
    <span aria-hidden="true">
      <EnamelDie/>
      <svg className="turn-die-tap" viewBox="0 0 64 68">
        <g stroke="#5d3117" strokeLinejoin="round" strokeLinecap="round" strokeWidth="3">
          <path fill="#fff8df" d="M23 53L5 29Q3 18 12 22L21 31V8C21 1 32 1 32 8V23C33 17 42 18 42 24C44 20 51 21 52 27C56 24 61 27 61 33Q61 47 53 53Z"/>
          <path fill="#f9ae38" d="M22 52H54Q58 52 58 57V62H19V57Q19 52 22 52Z"/>
        </g>
      </svg>
    </span>
  </button>;
}
