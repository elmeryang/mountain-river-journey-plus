import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DataConnection, Peer } from 'peerjs';
import { command, emptyRoom, forPhone, join, leave, lobby, reassignOffline, run, skipOffline, start, type PhoneState, type Room } from '../game/party';
import { isPublicBoardState, publicBoard } from '../game/publicBoard';
import type { GameAction } from '../game/types';
import { maxLatencyCredit } from '../game/quiz';
import { QuizSync, readyWaitMs } from '../game/quizSync';
import { defaultRng } from '../game/rng';
import { duration } from './travel';
import { useQuizClock } from './QuizPanel';
import { claimSeat, listenForPhones, retryDelay, uuid, watchNetwork, type SignalStatus } from './partyRecovery';

const rng = defaultRng();
export function partyInvite(hash:string) {
  return /^#play=([a-f0-9-]{36}\.[a-f0-9-]{36})$/.exec(hash)?.[1];
}
type Link = { channel:DataConnection; seen:number; clock:QuizSync };

function snapshot(link:Link,room:Room,key:string,now:number) {
  const packet=forPhone(room,key,now);
  const quiz=packet?.play?.board.quiz;
  if (packet && quiz) {
    if (!quiz.readAt) link.clock.prepare(quiz.id,now);
    else packet.clockOffset=link.clock.schedule(quiz.id,now);
  }
  send(link.channel,packet);
}

function send(link:DataConnection,payload:unknown) {
  try { if (link.open) link.send(payload); }
  catch { link.close(); }
}

export function usePartyHost() {
  const [invite] = useState(()=>crypto.randomUUID()+'.'+crypto.randomUUID());
  const retry = useRef<()=>void>(()=>{});
  const [online,status] = useState<SignalStatus>('opening');
  const [room,setRoom] = useState(emptyRoom);
  const current = useRef(room);
  const links = useRef(new Map<string,Link>());
  const blockUntil = useRef(0);
  // Serialise input immediately. Two answers can arrive within one React frame.
  const publish = useCallback((next:Room)=>{
    const old = current.current;
    if (next===old) return;
    const now = Date.now();
    const move = next.game?.journey;
    if (!next.game) blockUntil.current=0;
    else if (move && move.serial!==old.game?.journey?.serial) blockUntil.current=now+duration(move);
    else if (!old.game?.dice && next.game.dice) blockUntil.current=now+1650;
    current.current=next;
    setRoom(next);
    for (const [key,link] of links.current) snapshot(link,next,key,now);
  },[]);
  const dispatch = useCallback((action:GameAction)=>publish(run(current.current,action,rng)),[publish]);
  useQuizClock(room.game?.quiz,dispatch,maxLatencyCredit);
  const finishReading = useCallback((id:string)=>dispatch({type:'END_READING',id,now:Date.now()}),[dispatch]);
  const beginQuiz = useCallback(()=>dispatch({type:'BEGIN_QUIZ',now:Date.now(),sync:true}),[dispatch]);
  const scheduleIfReady = useCallback(()=>{
    const {members,game}=current.current;
    const quiz=game?.quiz;
    if (!quiz || quiz.readAt || members.some(m=>m.online && links.current.get(m.key)?.clock.ready!==quiz.id)) return;
    dispatch({type:'SCHEDULE_QUIZ',id:quiz.id,now:Date.now()});
  },[dispatch]);
  const waitingId=room.game?.quiz?.readAt===0 ? room.game.quiz.id : undefined;
  useEffect(()=>{
    if (waitingId) scheduleIfReady();
  },[scheduleIfReady,waitingId,room.members]);
  useEffect(()=>{
    if (!waitingId) return;
    // A sleeping or unreachable phone cannot hold the whole table forever.
    const timer=window.setTimeout(()=>dispatch({type:'SCHEDULE_QUIZ',id:waitingId,now:Date.now()}),readyWaitMs);
    return ()=>clearTimeout(timer);
  },[dispatch,waitingId]);
  const finishStory = useCallback((serial:number)=>dispatch({type:'FINISH_ENCOUNTER',serial}),[dispatch]);
  const board = useMemo(()=>room.game ? publicBoard(room.game,room.game.phase==='shanghaiBonus') : null,[room.game]);
  const [recovering,setRecovering]=useState(false);
  const accepting=useRef(false);
  const [code,setCode]=useState('');
  type Request = {member:string; code:string; approve:(index:number)=>void; cancel:()=>void};
  const pending=useRef<Request | undefined>(undefined);
  function recover(open:boolean) {
    accepting.current=open;
    setRecovering(open);
    if (!open) pending.current?.cancel();
  }
  useEffect(()=>{
    const [id,token]=invite.split('.');
    let stopped=false;
    const connections = links.current;
    function attach(c:DataConnection) {
      if (stopped || c.metadata?.token!==token) { c.close(); return; }
      let key='', closed=false, requested=false;
      let authTimer=window.setTimeout(()=>{if(!key)c.close();},10000);
      function clearRequest() {
        if (pending.current?.cancel!==cancel) return;
        pending.current=undefined;
        setCode('');
      }
      function cancel() {
        clearTimeout(authTimer);
        clearRequest();
        send(c,{denied:'已结束核对，请重新扫码'});
        c.close();
      }
      const lost=()=>{
        closed=true;
        clearTimeout(authTimer);
        clearRequest();
        if(stopped || !key || connections.get(key)?.channel!==c) return;
        connections.delete(key);
        publish(leave(current.current,key));
      };
      function admit(member:string,next:Room) {
        key=member;
        clearTimeout(authTimer);
        const older=connections.get(key);
        const clock=new QuizSync();
        connections.set(key,{channel:c,seen:Date.now(),clock});
        send(c,clock.ping(Date.now()));
        older?.channel.close();
        publish(next);
      }
      // A new browser cannot claim a role by naming it. Only the host can
      // bind the live request to an offline seat after matching both screens.
      function verify(member:string) {
        const code=String(crypto.getRandomValues(new Uint16Array(1))[0]%10000).padStart(4,'0');
        const expires=Date.now()+90000;
        clearTimeout(authTimer);
        authTimer=window.setTimeout(cancel,90000);
        requested=true;
        pending.current={member,code,cancel,approve(index){
          if (stopped || !accepting.current || closed || !c.open || Date.now()>=expires) return cancel();
          const next=reassignOffline(current.current,index,member);
          if (next===current.current) return;
          clearRequest();
          admit(member,next);
          recover(false);
        }};
        setCode(code);
        send(c,{verify:code});
      }
      c.on('close',lost);
      c.on('error',lost);
      c.on('data',data=>{
        if(stopped || closed) return;
        if(!key) {
          if (requested) {
            if (data==='verify' && pending.current?.cancel===cancel) send(c,{verify:pending.current.code});
            return;
          }
          const member=(data as {hello?:string})?.hello;
          if(typeof member!=='string'||!uuid.test(member)) { c.close(); return; }
          const prev=current.current;
          const next=join(prev,member);
          if(next===prev) {
            if (prev.game && accepting.current) {
              if (pending.current?.member===member) pending.current.cancel();
              if (!pending.current) return verify(member);
              send(c,{denied:'另一部手机正在核对，请稍后再试'});
              return;
            }
            send(c,{denied:prev.game?'本局已开始':'本桌已满'});
            return;
          }
          admit(member,next);
          return;
        }
        const socket=connections.get(key);
        if(!socket || socket.channel!==c) return;
        const now=Date.now();
        socket.seen=now;
        if(data==='ping') { send(c,socket.clock.ping(now));return; }
        const message=data as {type?:string; id?:unknown; sent?:unknown; clientTime?:unknown};
        if (message?.type==='echo') {
          if (socket.clock.receive(message,now)) {
            if (message.id) scheduleIfReady();
            else if (current.current.game?.quiz?.readAt && socket.clock.latency===undefined) {
              // A fresh link may have joined an already scheduled question.
              snapshot(socket,current.current,key,now);
            }
          }
          return;
        }
        if (message?.type==='sync') { snapshot(socket,current.current,key,now);return; }
        if(now<blockUntil.current && !current.current.game?.quiz) return;
        const next=command(current.current,key,data,now,rng,socket.clock.latency);
        if(next===current.current) snapshot(socket,next,key,now);
        else publish(next);
      });
    }
    const signal=listenForPhones(id,attach,status);
    retry.current=signal.retry;
    let lastSweep=Date.now();
    const sweep=window.setInterval(()=>{
      const now=Date.now();
      // A frozen host hasn't been processing the other players' heartbeats.
      const suspended=now-lastSweep>10000;
      lastSweep=now;
      for (const [key,link] of connections) {
        if (suspended) link.seen=now;
        if(now-link.seen<=16000) continue;
        connections.delete(key);
        link.channel.close();
        publish(leave(current.current,key));
      }
    },3000);
    return ()=>{
      stopped=true;
      clearInterval(sweep);
      pending.current?.cancel();
      connections.clear();
      signal.stop();
    };
  },[invite,publish,scheduleIfReady]);
  return {invite,room,online,board,beginQuiz,finishReading,finishStory,
    retry:()=>retry.current(),recover,recovering,code,
    approve:(index:number)=>{ if (pending.current?.code===code) pending.current.approve(index); },
    start:()=>publish(start(current.current,rng)),
    skip:()=>publish(skipOffline(current.current,rng)),
    restart:()=>{recover(false);publish(lobby(current.current));}};
}

export function usePartyPhone(invite:string) {
  const [attempt,retry]=useState(0);
  const [packet,setPacket]=useState<PhoneState>();
  const [error,setError]=useState('');
  const [code,setCode]=useState('');
  const link=useRef<DataConnection | undefined>(undefined);
  useEffect(()=>{
    const [id,token]=invite.split('.');
    const seat=claimSeat(id);
    let stopped=false, paused=document.hidden, failures=0, generation=0;
    let peer:Peer|undefined, timer:number|undefined, deadline:number|undefined;
    let seen=0, joined=false, waiting=false;
    function drop() {
      ++generation;
      clearTimeout(timer);
      clearTimeout(deadline);
      joined=waiting=false;
      link.current=undefined;
      peer?.destroy();
      peer=undefined;
      setPacket(undefined);
      setCode('');
    }
    function fail(reason='连接中断，正在重连…',auto=true) {
      if (stopped) return;
      drop();
      stopped=!auto;
      setError(reason);
      if (auto && !paused && navigator.onLine) timer=window.setTimeout(connect,retryDelay(failures++));
    }
    function owner() {
      if (!stopped && !seat.owns()) fail('已在另一个页面继续游戏',false);
      return !stopped;
    }
    async function connect() {
      if (!owner() || paused) return;
      if (!navigator.onLine) return fail('网络已断开，联网后自动重连');
      drop();
      const version=generation;
      const active=()=>!stopped && generation===version;
      const lost=()=>{
        if (!active()) return;
        if (waiting) fail('核对已结束，请重新扫码',false);
        else fail();
      };
      deadline=window.setTimeout(lost,12000);
      try {
        const {Peer}=await import('peerjs');
        if (!active() || !owner()) return;
        const client=new Peer(crypto.randomUUID(),{secure:true});
        peer=client;
        client.on('error',()=>{if(!link.current?.open) lost();});
        client.on('disconnected',()=>{if(!link.current?.open) lost();});
        client.on('open',()=>{
          if (!active() || link.current) return;
          const c=client.connect(id,{metadata:{token},reliable:true});
          if (!c) return lost();
          link.current=c;
          c.on('open',()=>{if(active() && owner()) send(c,{hello:seat.key});});
          c.on('close',lost);
          c.on('error',lost);
          c.on('data',data=>{
            if(!active()) return;
            const probe=data as {type?:string;sent?:number};
            if (probe?.type==='clock') {
              seen=Date.now();
              send(c,{type:'echo',sent:probe.sent,clientTime:seen});
              return;
            }
            const m=data as PhoneState & {denied?:string; verify?:string};
            if(m?.denied) return fail(m.denied,false);
            if(m?.verify && /^\d{4}$/.test(m.verify) && !joined) {
              clearTimeout(deadline);
              deadline=window.setTimeout(lost,95000);
              waiting=true;
              setCode(m.verify);
              setError('');
              return;
            }
            if(!m || !Array.isArray(m.seats) || !m.seats[m.me] || (m.play && (!isPublicBoardState(m.play.board) ||
              m.play.own?.id!==m.me))) return;
            clearTimeout(deadline);
            seen=Date.now();
            failures=0;
            joined=true;
            waiting=false;
            setPacket(m);
            const quiz=m.play?.board.quiz;
            if (quiz && !quiz.readAt) send(c,{type:'echo',id:quiz.id,sent:m.now,clientTime:seen});
            setError('');
            setCode('');
          });
        });
      } catch { lost(); }
    }
    const wake=()=>{
      paused=false;
      if (!owner()) return;
      const c=link.current;
      if (!joined && !waiting) {
        if (!peer) void connect();
        return;
      }
      if (!c?.open) return void connect();
      // Verify the actual game channel. A suspended WebRTC link can still
      // report open after the host timed it out. A pong is not a snapshot.
      clearTimeout(deadline);
      deadline=window.setTimeout(()=>void connect(),1800);
      if (waiting) return send(c,'verify');
      if (Date.now()-seen>12000) setError('正在同步对局…');
      send(c,{type:'sync'});
    };
    const unwatch=watchNetwork(wake,()=>{
      paused=true;
      clearTimeout(timer);
      if (!navigator.onLine) fail('网络已断开，联网后自动重连');
      else if (joined) clearTimeout(deadline);
    });
    const changed=(e:StorageEvent)=>{ if(e.key===seat.name) owner(); };
    window.addEventListener('storage',changed);
    const pulse=window.setInterval(()=>{
      if (stopped || paused || !joined) return;
      if(Date.now()-seen>16000) return fail();
      if(link.current) send(link.current,'ping');
    },3000);
    setError('');
    void connect();
    return ()=>{
      stopped=true;
      unwatch();
      window.removeEventListener('storage',changed);
      clearInterval(pulse);
      drop();
    };
  },[invite,attempt]);
  return {packet,error,code,retry:()=>retry(v=>v+1),send:(data:object)=>{
    if(link.current && packet && !error) send(link.current,{...data,revision:packet.revision});
  }};
}
