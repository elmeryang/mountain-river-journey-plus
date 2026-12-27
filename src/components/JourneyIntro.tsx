import { useEffect } from 'react';
import { WIN_SCORE } from '../game/settlement';
import { scoringCard } from '../data/scoringCards';
import { TICKETS, TICKET_COLORS } from '../data/tickets';
import { PostcardArt } from './PublicCards';
import { PieceIcon } from './PieceIcon';
import './intro.css';

// Illustrations use a sample route and never consult a private hand.
function Roll() {
  return <>
    <div className="intro-die">
      {TICKET_COLORS.map((color, i) => {
        const face = TICKETS[color];
        const turn = i < 4 ? 'rotateY(' + 90*i + 'deg)' : 'rotateX(' + (i === 4 ? 90 : -90) + 'deg)';
        return <i key={color} style={{transform: turn + ' translateZ(.5em)'}}>
          <b style={{backgroundColor: face.hex, color: face.ink}}>{face.label}</b>
        </i>;
      })}
    </div>
    <svg className="intro-arrow" viewBox="0 0 92 32" fill="none" stroke="currentColor"
      strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 16h78M66 5l19 11-19 11" />
    </svg>
    <b className="intro-ticket">红票</b>
  </>;
}

function Collect() {
  return <>
    <div className="intro-steps">{[0,1,2,3].map(i => <i key={i} style={{animationDelay: i*.24+'s'}} />)}</div>
    <div className="intro-piece"><PieceIcon pieceId="panda" size="100%" /></div>
    <div className="intro-postcard">
      <PostcardArt id="shenyang" />沈阳<b>+{scoringCard('shenyang')!.points}</b>
    </div>
  </>;
}

function Total() {
  return <div className="intro-sum">
    <b>城市卡<br />{WIN_SCORE-3} 分</b>＋<b>目的地牌<br />3 分</b>＝<b>{WIN_SCORE} 分</b>
  </div>;
}

const lessons = [
  { duration: 4500, mark: '壹', title: '掷彩骰，拿车票', art: Roll,
    lines: ['点落下的骰子，按颜色拿票。GO 任选，车票不计分。', '点亮起的终点，一次能走多站，每段一张同色票。'] },
  { duration: 4500, mark: '贰', title: '停在标分城市，收卡得分', art: Collect,
    lines: ['停在标有分值的城市才能收卡，路过不算。', '每张 1–4 分。听完题目和选项再抢答，最快答对得 2 分，其他上榜者各得 1 分。'] },
  { duration: 6000, mark: '叁', title: '到站满 ' + WIN_SCORE + ' 分即胜', art: Total,
    lines: ['停在自己的秘密目的地，', '加上目的地牌满 ' + WIN_SCORE + ' 分，先达成者获胜。', '分数不足就继续收卡，再回来。'] },
];

type Props = { step: number; onStep?: (next: number) => void; close?: () => void };
export function JourneyIntro({step, onStep, close}: Props) {
  const lesson = lessons[step];
  const last = step === lessons.length - 1;
  useEffect(() => {
    if (!close || !onStep) return;
    const timer = window.setTimeout(() => last ? close() : onStep(step+1), lesson.duration);
    return () => window.clearTimeout(timer);
  }, [step, last, close, onStep, lesson.duration]);

  return <section className="journey-intro" role={close ? 'dialog' : 'region'}
    aria-label="开场讲解" aria-modal={close ? true : undefined}
    onKeyDown={event => { if (event.key === 'Escape') close?.(); }}>
    <div className="journey-scroll">
      <div aria-live="polite" aria-atomic="true">
        <div className="intro-page" key={step}>
          <h2><span>{lesson.mark}</span>{lesson.title}</h2>
          <div className="intro-scene" aria-hidden="true"><lesson.art /></div>
          <p>{lesson.lines.map(line => <span key={line}>{line}</span>)}</p>
        </div>
      </div>
      {close && <div className="intro-controls">
        <button type="button" onClick={close}>跳过讲解</button>
        <span aria-hidden="true">{lessons.map((item,i) =>
          <i key={item.mark} className={i === step ? 'active' : ''} />)}</span>
        <button type="button" className="primary" onClick={() => last ? close() : onStep?.(step+1)} autoFocus>{last ? '出发' : '下一步'}</button>
      </div>}
    </div>
  </section>;
}
