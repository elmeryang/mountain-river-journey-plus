import { north } from '../data/quizNorth';
import { coast } from '../data/quizCoast';
import { west } from '../data/quizWest';
import { pickOne, shuffle } from './rng';
import { hasWon, settleGame } from './settlement';
import type { CityId, GameState, Rng } from './types';

export const questions: Partial<Record<CityId, readonly string[]>> = { ...north, ...west, ...coast };
export const quizTime = 15000;
export type QuizView = {
  id: string;
  question: string;
  options: string[];
  deadline: number;
  attempted: number[];
  winner: number | null;
  answer: number | null;
};
export type Quiz = QuizView & { correct: number };
export type QuizAction =
  | { type:'BEGIN_QUIZ'; now:number }
  | { type:'ANSWER'; id:string; playerId:number; choice:number; now:number }
  | { type:'TIMEOUT'; id:string; now:number };

export function openQuiz(state:GameState, rng:Rng, now:number): GameState {
  const city = state.scoringOverlay?.cityId;
  if (!city || state.quiz) return state;
  const bank = questions[city]!;
  const used = state.asked?.[city] ?? [];
  const seen = used.length >= bank.length ? [] : used;
  const index = pickOne(rng,bank.map((_,i)=>i).filter(i=>!seen.includes(i)));
  const [question, ...answers] = bank[index].split('|');
  const options = shuffle(rng,answers);
  const quiz = { id:city+'-'+state.journey?.serial+'-'+now, question, options,
    deadline:now+quizTime, attempted:[], winner:null, answer:null, correct:options.indexOf(answers[0]) };
  return {...state, quiz, asked:{...state.asked,[city]:[...seen,index]}};
}

export function resolveQuiz(state:GameState, action:Exclude<QuizAction,{type:'BEGIN_QUIZ'}>): GameState {
  const q = state.quiz;
  if (!q || q.id !== action.id || q.answer !== null) return state;
  if (action.now >= q.deadline) return {...state,quiz:{...q,answer:q.correct}};
  if (action.type !== 'ANSWER') return state;
  const {playerId:id,choice} = action;
  if (!Number.isInteger(id) || !state.players[id] || q.attempted.includes(id) ||
    !Number.isInteger(choice) || choice < 0 || choice >= q.options.length) return state;
  const attempted = [...q.attempted,id];
  if (choice !== q.correct) return {...state, quiz:{...q,attempted,
    answer: attempted.length === state.players.length ? q.correct : null }};
  const players = state.players.map(p => p.id === id ? {...p, quizPoints:(p.quizPoints ?? 0)+1} : p);
  const next = {...state, players, quiz:{...q, attempted, winner:id, answer:q.correct},
    log:[...state.log.slice(-40), players[id].name+' 抢答正确，获得 1 分']};
  if (state.phase !== 'settlement' && !hasWon(players[id])) return next;
  // An arrival that already won takes priority over a subsequent quiz point.
  return {...next, ...settleGame(players), winnerIds:state.winnerIds.length ? state.winnerIds : [id],
    phase:'settlement', encounter:null, reachableCityIds:[], selectedPath:null, dice:null};
}

export function visibleQuiz(q:Quiz):QuizView {
  const {id,question,options,deadline,attempted,winner,answer} = q;
  return {id,question,options,deadline,attempted,winner,answer};
}

export function validQuiz(q:QuizView, count:number) {
  const seat = (n:number) => Number.isInteger(n) && n>=0 && n<count;
  return !!q && Object.keys(q).length === 7 && typeof q.id === 'string' && typeof q.question === 'string' &&
    Array.isArray(q.options) && q.options.length === 3 && q.options.every(v=>typeof v==='string') &&
    Number.isFinite(q.deadline) && Array.isArray(q.attempted) && q.attempted.length<=count &&
    q.attempted.every(seat) && (q.winner===null || seat(q.winner)) &&
    (q.answer===null || (Number.isInteger(q.answer) && q.answer>=0 && q.answer<3));
}
