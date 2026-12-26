import type { DataConnection, Peer } from 'peerjs';

export const uuid = /^[a-f0-9-]{36}$/;
const prefix = 'journey-seat-';
const ttl = 12 * 60 * 60 * 1000;

type SeatRecord = { key:string; owner:string; expires:number };

function readSeat(name:string):SeatRecord|undefined {
  try {
    const raw = localStorage.getItem(name);
    if (!raw) return;
    const seat = JSON.parse(raw);
    if (uuid.test(seat.key) && uuid.test(seat.owner) && seat.expires > Date.now()) return seat;
    localStorage.removeItem(name);
  } catch { /* Storage may be disabled. */ }
}

// Persist only a random credential. A new scan in the same browser becomes
// the controller. A frozen tab must check ownership before it can reconnect.
export function claimSeat(id:string) {
  const name = prefix + id;
  const owner = crypto.randomUUID();
  let published = false;
  let key = readSeat(name)?.key;
  if (!key) {
    try {
      const old = sessionStorage.getItem(name);
      if (old && uuid.test(old)) key = old;
    } catch { /* Private browsing can also disable session storage. */ }
  }
  key ??= crypto.randomUUID();
  try { sessionStorage.setItem(name,key); } catch { /* In-memory fallback. */ }
  try {
    for (const saved of Object.keys(localStorage)) {
      if (saved.startsWith(prefix) && saved!==name) readSeat(saved);
    }
    localStorage.setItem(name,JSON.stringify({key,owner,expires:Date.now()+ttl}));
    published = true;
  } catch { /* The original tab can still reconnect without local storage. */ }
  return {key,name,owns:()=>{
    if (!published) return true;
    const current = readSeat(name);
    return !current || current.owner===owner;
  }};
}

export const retryDelay = (failures:number) => Math.min(8000,600 * 2 ** failures);

// pagehide/pageshow also cover pages kept in the back/forward cache.
export function watchNetwork(wake:()=>void,sleep:()=>void) {
  const sync = () => document.hidden || !navigator.onLine ? sleep() : wake();
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  window.addEventListener('pagehide',sleep);
  window.addEventListener('online',sync);
  window.addEventListener('offline',sleep);
  return ()=>{
    document.removeEventListener('visibilitychange',sync);
    window.removeEventListener('pageshow',sync);
    window.removeEventListener('pagehide',sleep);
    window.removeEventListener('online',sync);
    window.removeEventListener('offline',sleep);
  };
}

export type SignalStatus = 'opening'|'ready'|'failed';

// The host's signalling socket admits new phones. Existing WebRTC games
// keep running while that socket reconnects, including on a manual retry.
export function listenForPhones(id:string,attach:(c:DataConnection)=>void,status:(s:SignalStatus)=>void) {
  let peer:Peer|undefined;
  let timer:number|undefined, deadline:number|undefined;
  let stopped=false, opening=false, ready=false, failures=0;
  let pausedAt=0, resetting=false;
  function failed() {
    if (stopped || timer!==undefined) return;
    opening=ready=false;
    clearTimeout(deadline);
    status('failed');
    if (!pausedAt && navigator.onLine) timer=window.setTimeout(connect,retryDelay(failures++));
  }
  async function connect() {
    if (stopped || opening) return;
    clearTimeout(timer);
    timer=undefined;
    if (!navigator.onLine) return failed();
    opening=true;
    ready=false;
    deadline=window.setTimeout(failed,12000);
    try {
      const {Peer}=await import('peerjs');
      if (stopped || !opening) return;
      if (peer && !peer.destroyed) {
        // PeerJS can emit error before disconnected. Re-enter only here,
        // after its error handler has finished transitioning.
        if (!peer.disconnected) {
          resetting=true;
          try { peer.disconnect(); } finally { resetting=false; }
        }
        peer.reconnect();
        return;
      }
      const client=new Peer(id,{secure:true});
      peer=client;
      client.on('connection',attach);
      client.on('open',()=>{
        if(stopped || peer!==client) return;
        clearTimeout(deadline);
        clearTimeout(timer);
        timer=undefined;
        failures=0;
        opening=false;
        ready=true;
        status('ready');
      });
      client.on('disconnected',()=>{ if (client===peer && !resetting) failed(); });
      client.on('error',e=>{
        if(client===peer && e.type!=='peer-unavailable' && e.type!=='webrtc') failed();
      });
    } catch { failed(); }
  }
  const unwatch=watchNetwork(()=>{
    const stale = pausedAt && Date.now()-pausedAt>15000;
    pausedAt=0;
    if (!ready || stale) void connect();
  },()=>{
    pausedAt ||= Date.now();
    clearTimeout(timer);
    timer=undefined;
    if (!navigator.onLine) failed();
  });
  void connect();
  return {
    retry:()=>void connect(),
    stop:()=>{
      stopped=true;
      unwatch();
      clearTimeout(timer);
      clearTimeout(deadline);
      peer?.destroy();
    }
  };
}
