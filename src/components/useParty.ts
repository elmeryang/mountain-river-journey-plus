import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DataConnection, Peer } from 'peerjs';
import { command, emptyRoom, forPhone, join, leave, lobby, run, skipOffline, start, type PhoneState, type Room } from '../game/party';
import { isPublicBoardState, publicBoard } from '../game/publicBoard';
import type { GameAction } from '../game/types';
import { defaultRng } from '../game/rng';
import { duration } from './travel';
import { useQuizClock } from './QuizPanel';

const rng = defaultRng();
const uuid = /^[a-f0-9-]{36}$/;
export function partyInvite(hash:string) {
  return /^#play=([a-f0-9-]{36}\.[a-f0-9-]{36})$/.exec(hash)?.[1];
}
type Link = { channel:DataConnection; seen:number };

function send(link:DataConnection,payload:unknown) {
  try { if (link.open) link.send(payload); }
  catch { link.close(); }
}

export function usePartyHost() {
  const [invite] = useState(()=>crypto.randomUUID()+'.'+crypto.randomUUID());
  const [attempt,retry] = useState(0);
  const [online,status] = useState<'opening'|'ready'|'failed'>('opening');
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
    for (const [key,{channel}] of links.current) send(channel,forPhone(next,key,now));
  },[]);
  const dispatch = useCallback((action:GameAction)=>publish(run(current.current,action,rng)),[publish]);
  useQuizClock(room.game?.quiz,dispatch);
  const beginQuiz = useCallback(()=>dispatch({type:'BEGIN_QUIZ',now:Date.now()}),[dispatch]);
  const finishStory = useCallback((serial:number)=>dispatch({type:'FINISH_ENCOUNTER',serial}),[dispatch]);
  const board = useMemo(()=>room.game ? publicBoard(room.game,room.game.phase==='shanghaiBonus') : null,[room.game]);
  useEffect(()=>{
    const [id,token]=invite.split('.');
    let stopped=false, peer:Peer|undefined;
    const connections = links.current;
    const fail = () => { if (!stopped) status('failed'); };
    const timeout=window.setTimeout(fail,18000);
    function attach(c:DataConnection) {
      if (stopped || c.metadata?.token!==token) { c.close(); return; }
      let key='';
      const authTimer=window.setTimeout(()=>{if(!key)c.close();},10000);
      const lost=()=>{
        clearTimeout(authTimer);
        if(stopped || !key || connections.get(key)?.channel!==c) return;
        connections.delete(key);
        publish(leave(current.current,key));
      };
      c.on('close',lost);
      c.on('error',lost);
      c.on('data',data=>{
        if(stopped) return;
        if(!key) {
          const member=(data as {hello?:string})?.hello;
          if(typeof member!=='string'||!uuid.test(member)) { c.close(); return; }
          const prev=current.current;
          const next=join(prev,member);
          if(next===prev) { send(c,{denied:prev.game?'本局已开始':'本桌已满'}); return; }
          key=member;
          clearTimeout(authTimer);
          const older=connections.get(key);
          connections.set(key,{channel:c,seen:Date.now()});
          older?.channel.close();
          publish(next);
          return;
        }
        const socket=connections.get(key);
        if(!socket || socket.channel!==c) return;
        const now=Date.now();
        socket.seen=now;
        if(data==='ping') { send(c,'pong');return; }
        if(now<blockUntil.current && !current.current.game?.quiz) return;
        const next=command(current.current,key,data,now,rng);
        if(next===current.current) send(c,forPhone(next,key,now));
        else publish(next);
      });
    }
    void import('peerjs').then(({Peer})=>{
      if(stopped) return;
      peer=new Peer(id,{secure:true});
      peer.on('connection',attach);
      peer.on('open',()=>{if(!stopped){clearTimeout(timeout);status('ready');}});
      peer.on('disconnected',fail);
      peer.on('error',e=>{if(e.type!=='peer-unavailable' && e.type!=='webrtc') fail();});
    }).catch(fail);
    const sweep=window.setInterval(()=>{
      for (const [key,link] of connections) if(Date.now()-link.seen>16000) {
        connections.delete(key);
        link.channel.close();
        publish(leave(current.current,key));
      }
    },3000);
    return ()=>{
      stopped=true;
      clearTimeout(timeout);clearInterval(sweep);
      connections.clear();
      peer?.destroy();
    };
  },[invite,attempt,publish]);
  return {invite,room,online,board,beginQuiz,finishStory,
    retry:()=>{
      let next=current.current;
      for (const key of links.current.keys()) next=leave(next,key);
      publish(next);status('opening');retry(n=>n+1);
    },
    start:()=>publish(start(current.current,rng)),
    skip:()=>publish(skipOffline(current.current,rng)),
    restart:()=>publish(lobby(current.current))};
}

export function usePartyPhone(invite:string) {
  const [key]=useState(()=>{
    const name='journey-seat-'+invite.split('.')[0];
    const fresh=crypto.randomUUID();
    try {
      const old=sessionStorage.getItem(name);
      if(old && uuid.test(old)) return old;
      sessionStorage.setItem(name,fresh);
    } catch { /* Ephemeral seat for browsers without session storage. */ }
    return fresh;
  });
  const [attempt,retry]=useState(0);
  const [packet,setPacket]=useState<PhoneState>();
  const [error,setError]=useState('');
  const link=useRef<DataConnection | undefined>(undefined);
  useEffect(()=>{
    const [id,token]=invite.split('.');
    let stopped=false, peer:Peer|undefined, seen=Date.now();
    let reconnect:number|undefined;
    setError('');
    const fail=(reason='连接中断，正在重连…',auto=true)=>{
      if(stopped) return;
      stopped=true;
      setPacket(undefined);
      setError(reason);
      peer?.destroy();
      if(auto) reconnect=window.setTimeout(()=>retry(n=>n+1),2800);
    };
    void import('peerjs').then(({Peer})=>{
      if(stopped) return;
      peer=new Peer(crypto.randomUUID(),{secure:true});
      peer.on('error',()=>fail());
      peer.on('open',()=>{
        if(stopped || !peer || link.current) return;
        const c=peer.connect(id,{metadata:{token},reliable:true});
        link.current=c;
        c.on('open',()=>send(c,{hello:key}));
        c.on('close',()=>fail());
        c.on('error',()=>fail());
        c.on('data',data=>{
          if(stopped) return;
          seen=Date.now();
          if(data==='pong') return;
          const m=data as PhoneState & {denied?:string};
          if(m?.denied) return fail(m.denied,false);
          if(!m || !Array.isArray(m.seats) || !m.seats[m.me] || (m.play && (!isPublicBoardState(m.play.board) ||
            m.play.own?.id!==m.me))) return;
          setPacket(m);setError('');
        });
      });
    }).catch(()=>fail());
    const pulse=window.setInterval(()=>{
      if(stopped) return;
      if(Date.now()-seen>16500) return fail();
      if(link.current) send(link.current,'ping');
    },3000);
    return ()=>{stopped=true;clearTimeout(reconnect);clearInterval(pulse);link.current=undefined;peer?.destroy();};
  },[invite,attempt,key]);
  return {packet,error,retry:()=>retry(v=>v+1),send:(data:object)=>{
    if(link.current&&!error) send(link.current,{...data,revision:packet?.revision});
  }};
}
