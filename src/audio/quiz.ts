import clips from '../data/quizClips.json';
import type { QuizView } from '../game/quiz';
import { rollSound } from './RollSound';

type Track = { file:string; ms:number[] };
const tracks:Record<string,Track> = clips;

// Each file contains the prompt, three letters, then the three answers in
// lexical order. The recording itself doesn't identify the correct choice.
export function quizScript({question,options}:Pick<QuizView,'question'|'options'>) {
  const sorted=[...options].sort();
  const track=tracks[[question,...sorted].join('|')];
  if (!track) return;
  const order=[0,...options.flatMap((word,i)=>[1+i,4+sorted.indexOf(word)])];
  let elapsed=0;
  const parts=order.map((index,i)=>{
    const offset=track.ms.slice(0,index).reduce((a,b)=>a+b,0);
    const ms=track.ms[index];
    const part={offset,ms,at:elapsed};
    elapsed+=ms+(i===0 ? 210 : i%2 ? 95 : i===6 ? 0 : 155);
    return part;
  });
  return {file:track.file,parts,duration:elapsed};
}

type Script = ReturnType<typeof quizScript>;
let last: {ctx:AudioContext; file:string; buffer:Promise<AudioBuffer|null>} | undefined;

// Preload during synchronization. Retain only one decoded question.
export function prepareQuiz(script:Script) {
  const ctx=rollSound.output;
  if (!script || !ctx?.decodeAudioData) return;
  const {file}=script;
  if (last?.file===file && last.ctx===ctx) return last.buffer;
  const buffer=fetch(import.meta.env.BASE_URL+'quiz/'+file+'.mp3?v=vivian1')
    .then(response=>response.arrayBuffer())
    .then(bytes=>ctx.decodeAudioData(bytes))
    .catch(()=>{
      if (last?.buffer===buffer) last=undefined;
      return null;
    });
  last={ctx,file,buffer};
  return buffer;
}

// Only the device running the game advances the round. Muted or unavailable
// audio gives everyone the same reading time, including all three choices.
export function readQuiz(script:Script, volume:number, mark:(choice:number)=>void, ended:()=>void) {
  const ctx=rollSound.output;
  const nodes:AudioBufferSourceNode[]=[];
  let bus:GainNode|undefined;
  let active=true;
  let timedOut=false;
  let timer:number;
  const duration=script?.duration ?? 10000;
  const stop=()=>{
    active=false;
    clearTimeout(timer);
    for (const node of nodes) { node.onended=null; node.stop(); }
    bus?.disconnect();
  };
  const finish=()=>{
    if (!active) return;
    stop();
    ended();
  };
  const fallback=()=>{
    if (!active) return;
    clearTimeout(timer);
    timer=window.setTimeout(finish,duration);
  };
  const play=async ()=>{
    if (!script || !ctx || !volume || !ctx.decodeAudioData) return fallback();
    // A stalled download or suspended context must not freeze the table.
    timer=window.setTimeout(()=>{ timedOut=true; fallback(); },3000);
    if (ctx.state!=='running') await ctx.resume();
    if (!active || timedOut) return;
    const buffer=await prepareQuiz(script);
    if (!active || timedOut) return;
    if (!buffer || ctx.state!=='running') return fallback();
    clearTimeout(timer);
    bus=ctx.createGain();
    bus.gain.value=volume;
    bus.connect(ctx.destination);
    const start=ctx.currentTime+.05;
    for (const [i,part] of script.parts.entries()) {
      const source=ctx.createBufferSource();
      source.buffer=buffer;
      source.connect(bus);
      if (i===6) source.onended=finish;
      else if (i%2===0) source.onended=()=>{ if (active) mark(i/2); };
      source.start(start+part.at/1000,part.offset/1000,part.ms/1000);
      nodes.push(source);
    }
    // WebKit can lose the last ended event after audio interruption.
    timer=window.setTimeout(finish,duration+3000);
  };
  void play().catch(()=>{ if (!timedOut) fallback(); });
  return stop;
}
