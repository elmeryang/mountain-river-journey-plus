import { command, emptyRoom, forPhone, join, leave, lobby, reassignOffline, readyToStart, run, skipOffline, start, type Room } from '../../src/game/party';
import { PIECE_IDS } from '../../src/data/pieces';
import { isPublicBoardState } from '../../src/game/publicBoard';

const rng=()=>.1;
const first='secret-one',second='secret-two';
function send(room:Room,key:string,type:string,props:object={}) {
  return command(room,key,{type,revision:room.revision,...props},5000,rng);
}
function two() {
  let r=join(join(emptyRoom(),first),second);
  r=send(r,first,'pick',{piece:'panda'});
  return send(r,second,'pick',{piece:'lion'});
}

it('reserves distinct characters, allows only the leader to start, and enforces six seats',()=>{
  let r=join(emptyRoom(),first);
  expect(start(r,rng)).toBe(r);
  expect(leave(r,first)).toEqual(emptyRoom());
  expect(run(r,{type:'ROLL_DICE'},rng)).toBe(r);
  expect(command(r,first,null,0,rng)).toBe(r);
  for(const [i,piece] of PIECE_IDS.entries()){
    const key=i?String(i):first;
    r=join(r,key);
    r=send(r,key,'pick',{piece});
  }
  expect(r.members.length).toBe(6);
  expect(readyToStart(r.members)).toBe(true);
  expect(join(r,'extra')).toBe(r);
  expect(send(r,'2','pick',{piece:PIECE_IDS[0]})).toBe(r);
  expect(send(r,'2','start')).toBe(r);
  expect(send(r,first,'start').game!.players.map(p=>p.pieceId)).toEqual(PIECE_IDS);
});

it('isolates secret cards and reconnects the same seat without reopening admission',()=>{
  let r=start(two(),rng);
  for(const [i,key] of [first,second].entries()) {
    const packet=forPhone(r,key,0)!;
    expect(packet.play!.own).toEqual(r.game!.players[i]);
    expect(isPublicBoardState(packet.play!.board)).toBe(true);
    const raw=JSON.stringify(packet);
    expect(raw).not.toContain('secret-');
    expect(raw).not.toContain('scoringDeck');
    expect(raw.match(/destinationId/g)).toHaveLength(1);
  }
  expect(join(r,'stranger')).toBe(r);
  r=leave(r,first);
  expect(forPhone(r,first,0)).toBeNull();
  expect(send(r,first,'ROLL_DICE')).toBe(r);
  const back=join(r,first);
  expect(forPhone(back,first,1)!.play!.own).toBe(r.game!.players[0]);
  expect(skipOffline(back,rng)).toBe(back);
  expect(skipOffline(r,rng).game!.currentPlayerIndex).toBe(1);
  expect(lobby(r).members).toHaveLength(1);
});

it('authorizes a roll and route once, then accepts simultaneous answers by connection',()=>{
  let r=start(two(),()=>.091);
  expect(send(r,second,'ROLL_DICE')).toBe(r);
  expect(send(r,first,'RESTART')).toBe(r);
  expect(send(r,first,'CONFIRM')).toBe(r);
  r=send(r,first,'ROLL_DICE');
  expect(send(r,first,'STAY',{revision:0})).toBe(r);
  expect(send(r,first,'SELECT_CITY',{cityId:'lhasa'})).toBe(r);
  r=send(r,first,'SELECT_CITY',{cityId:'shenyang'});
  r=send(r,first,'CONFIRM');
  expect(send(r,second,'ROLL_DICE')).toBe(r);
  r=run(r,{type:'BEGIN_QUIZ',now:800},rng);
  const {id,correct}=r.game!.quiz!;
  expect(send(r,first,'END_READING',{id})).toBe(r);
  expect(send(r,first,'answer',{id,choice:correct})).toBe(r);
  r=run(r,{type:'END_READING',id,now:4400},rng);
  expect(send(r,first,'answer',{id:'stale',choice:correct})).toBe(r);
  const pick={id,revision:r.revision,playerId:0,choice:correct};
  r=send(r,first,'answer',{...pick,choice:(correct+1)%3});
  r=send(r,second,'answer',pick);
  expect(r.game!.quiz?.awards).toEqual([{playerId:1,points:2}]);
  expect(send(r,first,'answer',pick)).toBe(r);
  expect(forPhone(r,first,2)!.play!.board.scores).toEqual([2,2]);
});

it('supports double GO, retention and passing a disconnected turn',()=>{
  let r=run(start(two(),rng),{type:'ROLL_DICE'},()=>.99);
  expect(send(r,first,'CHOOSE_GO_COLOR',{color:'pink'})).toBe(r);
  expect(skipOffline(leave(r,first),rng).game!.currentPlayerIndex).toBe(1);
  r=send(r,first,'CHOOSE_GO_COLOR',{color:'green'});
  r=send(r,first,'CHOOSE_GO_COLOR',{color:'purple'});
  expect(send(r,first,'STAY').game!.players[0].hand).toEqual(['green','purple']);
  const bonus:Room={...r,game:{...r.game!,phase:'shanghaiBonus',bonusRemaining:2}};
  expect(skipOffline(leave(bonus,first),rng).game!.currentPlayerIndex).toBe(1);
  const free:Room={...r,game:{...r.game!,phase:'freeMove'}};
  expect(send(free,first,'SKIP_FREE_MOVE').game!.currentPlayerIndex).toBe(1);
  expect(skipOffline(leave(free,first),rng).game!.currentPlayerIndex).toBe(1);
});

it('only rotates an offline credential and never deals again or admits its former owner',()=>{
  const playing=run(start(two(),rng),{type:'ROLL_DICE'},rng);
  const away=leave(playing,first);
  expect(reassignOffline(playing,0,'new')).toBe(playing);
  expect(reassignOffline(away,0,second)).toBe(away);
  expect(reassignOffline(away,-1,'new')).toBe(away);
  const back=reassignOffline(away,0,'new');
  expect(back.game).toBe(playing.game);
  expect(back.revision).toBe(playing.revision);
  expect(forPhone(back,'new',1)).toEqual(forPhone(playing,first,1));
  expect(forPhone(back,first,1)).toBeNull();
  expect(join(back,first)).toBe(back);
  expect(send(back,first,'STAY')).toBe(back);
  expect(send(back,'new','STAY').game!.currentPlayerIndex).toBe(1);
});
