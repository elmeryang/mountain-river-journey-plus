import { CITY_IDS } from '../data/cities';
import { PIECE_IDS } from '../data/pieces';
import { TICKET_COLORS } from '../data/tickets';
import { publicBoard, type PublicBoardState } from './publicBoard';
import { maxLatencyCredit } from './quiz';
import { reduceGame, startGame } from './reducer';
import type { GameAction, GameState, PieceId, PlayerState, Rng } from './types';

export type Seat = { piece: PieceId|null; online:boolean };
type Member = Seat & { key:string };
export type PhoneState = {
  seats:Seat[]; me:number; revision:number; now:number; clockOffset?:number;
  play: null | {
    board:PublicBoardState;
    own:PlayerState;
    phase:GameState['phase'];
    bonusRemaining?:1|2;
    pendingGoIndex:0|1|null;
  };
};

export type Room = { members:Member[]; game:GameState|null; revision:number };
export const emptyRoom = ():Room => ({members:[],game:null,revision:0});
export function seats(room:Room):Seat[] {
  return room.members.map(({piece,online})=>({piece,online}));
}
export function readyToStart(players:Seat[]) {
  return players.length >= 2 && players.every(p=>p.piece && p.online);
}

export function join(room:Room, key:string):Room {
  if (room.members.some(m=>m.key===key)) {
    return {...room,members:room.members.map(m=>m.key===key ? {...m,online:true}:m)};
  }
  if (room.game || room.members.length>=PIECE_IDS.length) return room;
  return {...room,members:[...room.members,{key,piece:null,online:true}]};
}

export function leave(room:Room,key:string):Room {
  return {...room, members:room.game ? room.members.map(m=>m.key===key ? {...m,online:false}:m)
    : room.members.filter(m=>m.key!==key)};
}

// Rotate the phone credential only after the host verifies a replacement.
// Preserve the board, player index and command revision exactly as they are.
export function reassignOffline(room:Room,index:number,key:string):Room {
  if (!room.game || room.game.phase==='settlement' || !room.members[index] || room.members[index].online ||
      room.members.some(m=>m.key===key)) return room;
  return {...room,members:room.members.map((member,i)=>i===index ? {...member,key,online:true}:member)};
}

export function start(room:Room,rng:Rng):Room {
  if (room.game || !readyToStart(room.members)) return room;
  return {...room,revision:room.revision+1,game:startGame(rng,room.members.map(m=>m.piece!))};
}

export function lobby(room:Room):Room {
  return {...room,game:null,members:room.members.filter(m=>m.online),revision:room.revision+1};
}

// Build each message separately. Never spread the room, the deck, or an
// opponent's PlayerState into a packet, even while the handoff is animated.
export function forPhone(room:Room,key:string,now:number):PhoneState|null {
  const me = room.members.findIndex(m=>m.key===key && m.online);
  if (me < 0) return null;
  const g = room.game;
  return {seats:seats(room),me,revision:room.revision,now,
    play:g ? {board:publicBoard(g,g.phase==='shanghaiBonus'), own:g.players[me],phase:g.phase,
      bonusRemaining:g.bonusRemaining,pendingGoIndex:g.pendingGoIndex} : null};
}

export function run(room:Room,action:GameAction,rng:Rng):Room {
  if (!room.game) return room;
  const game = reduceGame(room.game,action,rng);
  return game===room.game ? room : {...room,game,revision:room.revision+1};
}

// Never forward a remote object into the game reducer. Use the sender's
// connection for identity, and the host clock for simultaneous answers.
export function command(room:Room,key:string,data:unknown,now:number,rng:Rng,latency=0):Room {
  const id = room.members.findIndex(m=>m.key===key && m.online);
  if (id<0 || !data || typeof data!=='object') return room;
  const m = data as Record<string,unknown>;
  const g = room.game;
  if (!g) {
    if (m.type==='start' && id===0) return start(room,rng);
    const piece = PIECE_IDS.find(p=>p===m.piece);
    if (m.type!=='pick' || !piece || room.members.some(s=>s.piece===piece)) return room;
    return {...room,members:room.members.map((s,i)=>i===id?{...s,piece}:s)};
  }
  if (g.quiz && m.type==='answer' && m.id===g.quiz.id && typeof m.choice==='number') {
    // Only host observations are used. An expired packet cannot close the
    // quiz while another device's on-time answer is still in flight.
    const {startAt,deadline}=g.quiz;
    const credit=Math.max(0,Math.min(latency,maxLatencyCredit));
    if (!startAt || now<startAt || now-credit>=deadline) return room;
    return run(room,{type:'ANSWER',id:g.quiz.id,playerId:id,choice:m.choice,now:Math.max(startAt,now-credit)},rng);
  }
  if (g.currentPlayerIndex!==id || m.revision!==room.revision || g.scoringOverlay || g.encounter) return room;
  switch(m.type) {
    case 'ROLL_DICE': if (g.phase==='awaitRoll') return run(room,{type:'ROLL_DICE'},rng); break;
    case 'STAY': if (g.phase==='awaitMove') return run(room,{type:'STAY'},rng); break;
    case 'SELECT_CITY': {
      const cityId = g.reachableCityIds.find(c=>c===m.cityId);
      if (cityId && (g.phase==='awaitMove'||g.phase==='freeMove')) return run(room,{type:'SELECT_CITY',cityId},rng);
      break;
    }
    case 'SELECT_ROUTE':
      if (Array.isArray(m.path) && m.path.length<=g.reachableCityIds.length+1 &&
          m.path.every((id):id is typeof CITY_IDS[number]=>CITY_IDS.includes(id))) {
        return run(room,{type:'SELECT_ROUTE',path:m.path},rng);
      }
      break;
    case 'CONFIRM':
      if ((g.phase==='awaitMove'||g.phase==='freeMove') && g.selectedPath) return run(room,{type:'CONFIRM'},rng);
      break;
    case 'SKIP_FREE_MOVE': if (g.phase==='freeMove') return run(room,{type:'SKIP_FREE_MOVE'},rng); break;
    case 'CHOOSE_GO_COLOR':
    case 'CHOOSE_BONUS_COLOR': {
      const color = TICKET_COLORS.find(c=>c===m.color);
      if (color && (m.type==='CHOOSE_GO_COLOR' ? g.phase==='chooseGo' : g.phase==='shanghaiBonus')) {
        return run(room,{type:m.type,color},rng);
      }
    }
  }
  return room;
}

// The host can pass a disconnected player's turn without revealing a card
// or rolling on their behalf. Already rolled tickets stay in their hand.
export function skipOffline(room:Room,rng:Rng):Room {
  const g = room.game;
  if (!g || room.members[g.currentPlayerIndex].online || g.scoringOverlay || g.encounter || g.phase==='settlement') return room;
  if (g.phase==='freeMove') return run(room,{type:'SKIP_FREE_MOVE'},rng);
  let next = room;
  // At most two dice or two Shanghai tickets can remain.
  for (let i=0; i<2; i++) {
    if (next.game?.phase==='chooseGo') next=run(next,{type:'CHOOSE_GO_COLOR',color:'red'},rng);
    else if (next.game?.phase==='shanghaiBonus') next=run(next,{type:'CHOOSE_BONUS_COLOR',color:'red'},rng);
    else break;
  }
  if (next.game?.currentPlayerIndex!==g.currentPlayerIndex || next.game.turnSerial!==g.turnSerial) return next;
  if (next.game?.phase==='awaitRoll') next = {...next,game:{...next.game,phase:'awaitMove'}};
  return run(next,{type:'STAY'},rng);
}
