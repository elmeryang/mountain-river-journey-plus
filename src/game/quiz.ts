import { north } from '../data/quizNorth';
import { coast } from '../data/quizCoast';
import { west } from '../data/quizWest';
import { pickOne, shuffle } from './rng';
import { hasWon, settleGame } from './settlement';
import type { CityId, GameState, Rng } from './types';

export const questions: Partial<Record<CityId, readonly string[]>> = { ...north, ...west, ...coast };
export const quizTime = 15000;
export const countdownMs = 3000;
export const maxLatencyCredit = 250;
export function quizPlaces(count:number) {
  return Math.min(3, count - 1);
}
type Award = {playerId:number; points:number};
export type QuizView = {
  id: string;
  question: string;
  options: string[];
  startAt: number;
  deadline: number;
  attempted: number[];
  awards: Award[];
  answer: number | null;
};
// The host keeps the key and the provisional ranking private until everyone
// has submitted or time expires. Correct answers don't change live scores.
export type Quiz = QuizView & { correct: number; hits: {playerId:number; at:number}[] };
export type QuizAction =
  | { type:'BEGIN_QUIZ'; now:number; sync?:boolean }
  | { type:'SCHEDULE_QUIZ'; id:string; now:number }
  | { type:'ANSWER'; id:string; playerId:number; choice:number; now:number }
  | { type:'TIMEOUT'; id:string; now:number };

function schedule(now:number) {
  const startAt=now+countdownMs;
  return {startAt, deadline:startAt+quizTime};
}

export function openQuiz(state:GameState, rng:Rng, now:number, sync=false): GameState {
  const city = state.scoringOverlay?.cityId;
  if (!city || state.quiz) return state;
  const bank = questions[city]!;
  const used = state.asked?.[city] ?? [];
  const seen = used.length >= bank.length ? [] : used;
  const index = pickOne(rng,bank.map((_,i)=>i).filter(i=>!seen.includes(i)));
  const [question, ...answers] = bank[index].split('|');
  const options = shuffle(rng,answers);
  const quiz:Quiz = { id:city+'-'+state.journey?.serial+'-'+now, question, options,
    ...(sync ? {startAt:0,deadline:0} : schedule(now)), attempted:[], hits:[], awards:[],
    answer:null, correct:options.indexOf(answers[0]) };
  return {...state, quiz, asked:{...state.asked,[city]:[...seen,index]}};
}

function reveal(state:GameState, q:Quiz):GameState {
  // Stable sort breaks millisecond ties by receipt order, never by seat.
  const awards=[...q.hits].sort((a,b)=>a.at-b.at).slice(0,quizPlaces(state.players.length))
    .map(({playerId},i)=>({playerId,points:i===0?2:1}));
  const players=[...state.players];
  const log=[...state.log];
  for (const {playerId,points} of awards) {
    const p=players[playerId];
    players[playerId]={...p, quizPoints:(p.quizPoints ?? 0)+points};
    log.push(p.name+' 抢答正确，获得 '+points+' 分');
  }
  const next={...state,players,log:log.slice(-41),quiz:{...q,awards,answer:q.correct}};
  // Preserve a win on arrival. If several earn enough on this quiz, the
  // first eligible correct answer wins, even when seated later at the table.
  const winner=awards.find(({playerId})=>hasWon(players[playerId]));
  if (!winner && state.phase!=='settlement') return next;
  return {...next,...settleGame(players),winnerIds:winner && !state.winnerIds.length ? [winner.playerId] : state.winnerIds,
    phase:'settlement',encounter:null,reachableCityIds:[],selectedPath:null,dice:null};
}

export function resolveQuiz(state:GameState, action:Exclude<QuizAction,{type:'BEGIN_QUIZ'}>): GameState {
  const q = state.quiz;
  if (!q || q.id !== action.id || q.answer !== null || !Number.isFinite(action.now)) return state;
  if (action.type==='SCHEDULE_QUIZ') {
    return q.startAt ? state : {...state,quiz:{...q,...schedule(action.now)}};
  }
  if (!q.startAt || action.now < q.startAt) return state;
  if (action.now >= q.deadline) return reveal(state,q);
  if (action.type !== 'ANSWER') return state;
  const {playerId:id,choice} = action;
  if (!Number.isInteger(id) || !state.players[id] || q.attempted.includes(id) ||
    !Number.isInteger(choice) || choice < 0 || choice >= q.options.length) return state;
  const quiz = {...q,attempted:[...q.attempted,id],
    hits:choice===q.correct ? [...q.hits,{playerId:id,at:action.now}] : q.hits};
  return quiz.attempted.length === state.players.length ? reveal(state,quiz) : {...state,quiz};
}

export function visibleQuiz(q:Quiz):QuizView {
  const {id,question,options,startAt,deadline,attempted,awards,answer} = q;
  return {id,question,options,startAt,deadline,attempted,awards,answer};
}

export function validQuiz(q:QuizView, count:number) {
  const seat = (n:number) => Number.isInteger(n) && n>=0 && n<count;
  return !!q && Object.keys(q).length === 8 && typeof q.id === 'string' && typeof q.question === 'string' &&
    Array.isArray(q.options) && q.options.length === 3 && q.options.every(v=>typeof v==='string') &&
    Number.isSafeInteger(q.startAt) && (q.startAt>0 ? q.deadline===q.startAt+quizTime :
      q.startAt===0 && q.deadline===0 && q.answer===null && q.attempted?.length===0) &&
    Array.isArray(q.attempted) && q.attempted.length<=count && q.attempted.every(seat) &&
    new Set(q.attempted).size===q.attempted.length && Array.isArray(q.awards) &&
    q.awards.length<=quizPlaces(count) && q.awards.every((a,i)=>a && Object.keys(a).length===2 &&
      q.attempted.includes(a.playerId) && a.points===(i===0 ? 2 : 1)) &&
    new Set(q.awards.map(a=>a.playerId)).size===q.awards.length &&
    (q.answer===null ? !q.awards.length : Number.isInteger(q.answer) && q.answer>=0 && q.answer<3);
}
