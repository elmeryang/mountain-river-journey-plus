import { useCallback, useEffect, useRef, useState } from 'react';
import { isPublicBoardState, type PublicBoardState } from '../game/publicBoard';

interface Props {
  role: 'host' | 'display';
  snapshot?: PublicBoardState;
  onReceive?: (state: PublicBoardState) => void;
}

// Offline signalling via the two devices' clipboards. No relay or account.
export function readCode(input: string, type: 'offer' | 'answer'): RTCSessionDescriptionInit {
  const raw = input.replace(/\s/g, '');
  if (!raw.startsWith(type + '-') || raw.length > 65536) throw Error();
  const sdp = atob(raw.slice(type.length + 1));
  if (!sdp.startsWith('v=0') || !sdp.includes('m=application ') || /m=(audio|video) /.test(sdp)) throw Error();
  return { type, sdp };
}

export function usePairScreen({ role, snapshot, onReceive }: Props) {
  const host = role === 'host';
  const pc = useRef<RTCPeerConnection | null>(null);
  const channel = useRef<RTCDataChannel | null>(null);
  const output = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState('');
  const [input, setInput] = useState('');
  const [hint, setHint] = useState('');
  const [step, setStep] = useState<'start' | 'busy' | 'share' | 'connected'>('start');
  const connected = step === 'connected';

  const release = useCallback(() => {
    const old = pc.current;
    pc.current = null;
    channel.current?.close();
    channel.current = null;
    old?.close();
  }, []);
  const reset = useCallback((message = '') => {
    release();
    setStep('start');
    setCode('');
    setInput('');
    setHint(message);
  }, [release]);

  useEffect(() => release, [release]);
  useEffect(() => {
    if (step !== 'busy') return;
    const id = setTimeout(() => reset('连接超时，请检查局域网权限后重新配对。'), 18000);
    return () => clearTimeout(id);
  }, [step, reset]);
  useEffect(() => {
    if (host && connected && snapshot) {
      try { channel.current?.send(JSON.stringify(snapshot)); }
      catch { reset('连接已断开，请重新配对。'); }
    }
  }, [host, connected, snapshot, reset]);

  async function pair() {
    let remote: RTCSessionDescriptionInit | undefined;
    if (!host || code) {
      try { remote = readCode(input, host ? 'answer' : 'offer'); }
      catch {
        setHint(host ? '请粘贴完整的大屏回复码。' : '请粘贴完整的 iPad 配对码。');
        return;
      }
    }
    setStep('busy');
    setInput('');
    setHint('');
    let current = pc.current;
    try {
      if (current && remote) {
        await current.setRemoteDescription(remote);
        return;
      }
      const peer = new RTCPeerConnection({ iceServers: [] });
      pc.current = current = peer;
      const active = () => pc.current === peer;
      const fail = () => { if (active()) reset('连接已断开，请重新配对。'); };
      peer.onconnectionstatechange = () => {
        if (['failed', 'closed', 'disconnected'].includes(peer.connectionState)) fail();
      };
      function attach(data: RTCDataChannel) {
        if (!active() || channel.current || data.label !== 'public-board') return;
        channel.current = data;
        data.onclose = data.onerror = fail;
        const opened = () => {
          if (!active()) return;
          setStep('connected');
          setCode('');
          setHint('');
        };
        data.onopen = opened;
        if (!host) data.onmessage = event => {
          if (!active()) return;
          let state: unknown;
          try { state = JSON.parse(event.data); } catch { return; }
          if (isPublicBoardState(state)) onReceive?.(state);
        };
        if (data.readyState === 'open') opened();
      }
      if (host) attach(peer.createDataChannel('public-board'));
      else peer.ondatachannel = event => attach(event.channel);
      if (remote) await peer.setRemoteDescription(remote);
      await peer.setLocalDescription(host ? await peer.createOffer() : await peer.createAnswer());
      const gathered = () => {
        if (!active() || peer.iceGatheringState !== 'complete') return;
        const local = peer.localDescription!;
        if (!local.sdp.includes('a=candidate:')) {
          reset('未找到局域网地址，请允许浏览器访问本地网络。');
          return;
        }
        setCode(local.type + '-' + btoa(local.sdp));
        setStep('share');
      };
      peer.onicegatheringstatechange = gathered;
      gathered();
    } catch {
      if (pc.current === current) reset('配对失败，请重新生成配对码。');
    }
  }

  const name = host ? '配对码' : '回复码';
  const needInput = host ? step === 'share' : step === 'start';
  const panel = (
    <section className="pair-panel" aria-label="局域网配对">
      {step === 'start' && <small>用通用剪贴板或手动复制两次。请仅在自己的设备间传递配对信息。</small>}
      {step === 'busy' && <p>正在建立连接…</p>}
      {step === 'share' && <>
        <p>{host ? '把配对码粘贴到大屏，再把回复码粘贴回来。' : '将回复码粘贴回 iPad，点「完成配对」。'}</p>
        <input aria-label={name} readOnly ref={output} value={code} onFocus={e => e.currentTarget.select()} />
        <button onClick={async () => {
          try { await navigator.clipboard.writeText(code); setHint('已复制'); }
          catch { output.current?.select(); setHint('请手动复制选中的内容'); }
        }}>复制{name}</button>
      </>}
      {needInput && <input aria-label="粘贴配对信息" autoCapitalize="off" spellCheck={false}
        placeholder={host ? '粘贴大屏回复码' : '粘贴 iPad 配对码'}
        value={input} onChange={e => setInput(e.target.value)} />}
      {connected && <p>已连接，仅同步公开棋盘。</p>}
      {hint && <small role="status">{hint}</small>}
      {(step === 'start' || needInput) && <button className="primary"
        disabled={needInput && !input.trim()} onClick={pair}>
        {host ? code ? '完成配对' : '创建配对码' : '生成回复码'}
      </button>}
      {step !== 'start' && <button onClick={() => reset()}>{connected ? '断开连接' : '取消配对'}</button>}
    </section>
  );
  return { panel, connected };
}
