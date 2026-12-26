import { QRCodeSVG } from 'qrcode.react';
import { PIECES, pieceById } from '../data/pieces';
import { readyToStart } from '../game/party';
import { WIN_SCORE } from '../game/settlement';
import { PieceIcon } from './PieceIcon';
import { Title } from './SetupScreen';
import type { usePartyHost, usePartyPhone } from './useParty';
import './party.css';

export type Host = ReturnType<typeof usePartyHost>;
export type Phone = ReturnType<typeof usePartyPhone>;

export function PartyLobby({host, start}:{host:Host; start:()=>void}) {
  const url = new URL(location.pathname,location.origin);
  url.hash='play='+host.invite;
  const members=host.room.members;
  return <section className="party-lobby">
    <Title/>
    <div className="join-desk">
      <div className="ticket-invite">
        <h2>每人用手机扫码</h2>
        {host.online==='ready' ? <QRCodeSVG className="invite" value={url.href} size={380} marginSize={4} fgColor="#0c322f" />
          : host.online==='failed'? <button onClick={host.retry}>重试连接</button>:<p>正在准备二维码…</p>}
        <p>2–6 人 · 一人一部手机</p>
      </div>
      <div className="seat-list">
        <header><h2>旅人齐聚北京</h2><strong>{members.filter(m=>m.piece).length} / 6</strong></header>
        <ol>{PIECES.map((p,i)=>{
          const m=members[i];
          return <li key={p.id} className={m?.piece?'occupied':''}>
            <div>{m?.piece ? <PieceIcon pieceId={m.piece} size="100%" /> : i+1}</div>
            <b>{m?.piece ? pieceById(m.piece).name : m?'选角中':'待加入'}</b>
          </li>;
        })}</ol>
        <p>收卡后全员抢答 · 抵达秘密目的地且满 {WIN_SCORE} 分获胜</p>
        <button className="primary" onClick={start} disabled={!readyToStart(members)}>开始旅程</button>
      </div>
    </div>
    <a className="mode-link" href="?screen=public&pass=1">只有一部手机？切换到传机模式 ›</a>
  </section>;
}

export function PhoneLobby({phone}:{phone:Phone}) {
  const packet=phone.packet!;
  const picked=packet.seats[packet.me].piece;
  return <main className="party-wait">
    <section className="pick-seat">
      <h2>选择你的旅人</h2>
      <p>{packet.me===0?'你是领队 · 可以在这里开局':'第 '+(packet.me+1)+' 位旅人'}　·　已连接 {packet.seats.length} 人</p>
      <div>{PIECES.map(piece=>{
        const taken=packet.seats.some((s,i)=>i!==packet.me && s.piece===piece.id);
        return <button key={piece.id} aria-label={piece.name} disabled={taken} aria-pressed={piece.id===picked}
          onClick={()=>phone.send({type:'pick',piece:piece.id})}>
          <PieceIcon pieceId={piece.id} size="100%"/><span>{piece.name}</span>
          {taken ? <b>已选</b> : picked===piece.id && <b>我</b>}
        </button>;
      })}</div>
      {packet.me===0 ? <button className="primary" disabled={!readyToStart(packet.seats)}
        onClick={()=>phone.send({type:'start'})}>开始旅程</button> :
        <p>{picked? '已选'+pieceById(picked).name+'，等待开局':'点头像选角'}</p>}
    </section>
  </main>;
}
