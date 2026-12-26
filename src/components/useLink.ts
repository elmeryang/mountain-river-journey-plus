import { useEffect, useRef, useState } from 'react';
import type { DataConnection, Peer } from 'peerjs';
import { retryDelay, watchNetwork } from './partyRecovery';
import { isPublicBoardState, type PublicBoardState } from '../game/publicBoard';

type Status = 'idle' | 'connecting' | 'waiting' | 'linked' | 'failed';
type Endpoint = { snapshot: PublicBoardState } | { receive: (state: PublicBoardState) => void };

export function readInvite(hash: string) {
  return /^#join=([a-f0-9-]{36}\.[a-f0-9-]{36})$/.exec(hash)?.[1] ?? '';
}

// Only a display accepts incoming connections. The controller never accepts
// state or actions from another device, even from the paired display.
export function useLink(invite: string, endpoint: Endpoint) {
  const [status, setStatus] = useState<Status>('idle');
  const [attempt, retry] = useState(0);
  const failures = useRef(0);
  const channel = useRef<DataConnection | null>(null);
  const receive = 'receive' in endpoint ? endpoint.receive : undefined;
  const snapshot = 'snapshot' in endpoint ? endpoint.snapshot : undefined;
  useEffect(() => {
    if (!invite) {
      setStatus('idle');
      return;
    }
    const [id, token] = invite.split('.');
    let peer: Peer | undefined;
    let stopped = false;
    let heartbeat: ReturnType<typeof setInterval> | undefined;
    function stop() {
      stopped = true;
      clearTimeout(timer);
      clearInterval(heartbeat);
      channel.current = null;
      peer?.destroy();
    }
    function fail() {
      if (stopped) return;
      stop();
      setStatus('failed');
    }
    let timer = setTimeout(fail, 18000);
    setStatus('connecting');
    function attach(link: DataConnection) {
      if (stopped || channel.current || (receive && link.metadata?.token !== token)) {
        link.close();
        return;
      }
      channel.current = link;
      clearTimeout(timer);
      const lost = () => {
        if (stopped || channel.current !== link) return;
        if (!receive || peer?.disconnected) return fail();
        // Keep the same display ID listening so the phone can reconnect in place.
        clearTimeout(timer);
        clearInterval(heartbeat);
        channel.current = null;
        link.close();
        setStatus('waiting');
      };
      timer = setTimeout(lost, 18000);
      // Suspended tabs and abrupt device shutdowns can leave a WebRTC
      // channel open long after the other side is gone.
      let lastSeen = Date.now();
      link.on('open', () => {
        if (stopped || channel.current !== link) return;
        lastSeen = Date.now();
        if (receive) link.send('ready');
        heartbeat = setInterval(() => {
          if (Date.now() - lastSeen >= 12000) return lost();
          try { link.send('alive'); }
          catch { lost(); }
        }, 3000);
      });
      link.on('data', data => {
        if (stopped || channel.current !== link) return;
        lastSeen = Date.now();
        if (data === 'alive') return;
        if (receive) {
          if (!isPublicBoardState(data)) return;
          receive(data);
        } else if (data !== 'ready') return;
        clearTimeout(timer);
        setStatus('linked');
      });
      link.on('close', lost);
      link.on('error', lost);
    }
    void import('peerjs').then(({ Peer }) => {
      if (stopped) return;
      const client = new Peer(receive ? id! : crypto.randomUUID(), { secure: true });
      peer = client;
      client.on('error', () => { if (!channel.current?.open) fail(); });
      client.on('disconnected', () => { if (!channel.current?.open) fail(); });
      if (receive) client.on('connection', attach);
      client.on('open', () => {
        if (stopped) return;
        if (receive) {
          clearTimeout(timer);
          setStatus('waiting');
        } else attach(client.connect(id!, { metadata: { token }, reliable: true }));
      });
    }).catch(fail);
    return stop;
  }, [attempt, invite, receive]);

  useEffect(() => {
    if (!snapshot || status !== 'linked') return;
    try { channel.current?.send(snapshot); }
    catch { channel.current?.close(); setStatus('failed'); }
  }, [snapshot, status]);

  // In pass-and-play, the phone owns the match. Only reconnect the
  // projection, never reset the game or require another scan.
  useEffect(() => {
    if (status==='linked' || !invite) failures.current=0;
    if (status!=='failed' || !invite) return;
    let timer:number|undefined;
    const pause=()=>clearTimeout(timer);
    const resume=()=>{
      pause();
      retry(n=>n+1);
    };
    if (!document.hidden && navigator.onLine) timer=window.setTimeout(resume,retryDelay(failures.current++));
    const unwatch=watchNetwork(resume,pause);
    return ()=>{pause();unwatch();};
  },[status,invite]);

  return { status, reconnect: () => retry(n => n + 1) };
}
