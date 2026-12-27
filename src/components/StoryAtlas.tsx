import { useEffect, useRef, useState } from 'react';
import { CITIES } from '../data/cities';
import { scoringCard } from '../data/scoringCards';
import { ENCOUNTERS, effects, odds } from '../data/encounters';
import './storyAtlas.css';

const cities = [...CITIES].sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));
const filters = ['全部', '有卡城市', '其他站点'] as const;

export function EventList({volume}:{volume:number}) {
  const audio=useRef<HTMLAudioElement>(null);
  const [playing,setPlaying]=useState('');
  const [failed,setFailed]=useState(false);
  const [query,setQuery]=useState('');
  const [group,setGroup]=useState<typeof filters[number]>('全部');
  useEffect(()=>{
    const track=audio.current;
    return ()=>{ if (track && !track.paused) track.pause(); };
  },[]);
  const visible=cities.filter(({id,name})=>{
    if (group!=='全部' && !!scoringCard(id)!==(group==='有卡城市')) return false;
    const {good,bad}=ENCOUNTERS[id];
    return [name,id,id === 'taiwan' ? '台湾' : '',good.title,bad.title,effects[good.effect],effects[bad.effect]].some(
      text=>text.includes(query.trim().toLowerCase()));
  });
  function listen(key:string) {
    const track=audio.current!;
    track.pause();
    setFailed(false);
    if (playing===key) { setPlaying(''); return; }
    setPlaying(key);
    track.volume=volume;
    track.src=import.meta.env.BASE_URL+'voice/'+key+'.mp3';
    void track.play().catch(error=>{
      if (error.name==='AbortError') return;
      setFailed(true);
      setPlaying('');
    });
  }
  return <div className="event-list">
    <audio ref={audio} onEnded={()=>setPlaying('')}/>
    <div className="atlas-filters">
      <input type="search" placeholder="查城市、奇遇或奖励" aria-label="搜索奇遇" value={query}
        onChange={e=>setQuery(e.target.value)}/>
      <div role="group" aria-label="站点类型">
        {filters.map(f=><button key={f} aria-pressed={f===group} onClick={()=>setGroup(f)}>{f}</button>)}
      </div>
      <small aria-live="polite">{visible.length} 站</small>
    </div>
    {!volume && <p>声音已关闭，请先开启声音并调高音量。</p>}
    {failed && <p role="alert">配音未能加载，请重新试听。</p>}
    {!visible.length && <p>没找到相符的站点，请换个关键词或选择「全部」。</p>}
    <div className="atlas-grid">{visible.map(({id,name})=>{
      const city=ENCOUNTERS[id], points=scoringCard(id)?.points;
      return <section className="atlas-town" key={id} aria-label={name}>
        <div className="atlas-model">
          <img src={import.meta.env.BASE_URL+'art/cities/'+id+'.webp'} alt="" loading="lazy"/>
          <h3>{name}</h3>
          <small>{points?'城市卡 '+points+' 分':id==='beijing'?'出发地':'驿站'}</small>
        </div>
        <div className="atlas-pair">
          {(['good','bad'] as const).map(outcome=>{
            const key=id+'-'+outcome, selected=playing===key;
            const {title,effect}=city[outcome];
            return <button key={key} disabled={!volume} aria-pressed={selected} aria-label={title}
              aria-describedby={key} className={'atlas-choice '+outcome} onClick={()=>listen(key)}>
              <span><b>{title}</b><small id={key}>{outcome==='good'?'喜遇':'波折'} · {effects[effect]}</small></span>
              <i aria-hidden="true">{selected?'Ⅱ':'▶'}</i>
            </button>;
          })}
        </div>
      </section>;
    })}</div>
  </div>;
}

export function StoryAtlas() {
  return <main className="story-atlas">
    <header>
      <a href="./">‹ 返回游戏</a>
      <h1>山河奇遇录</h1>
      <p>{cities.length} 个站点，{cities.length*2} 段旅途故事。点事件听配音。</p>
      <div className="atlas-odds">
        <b>{odds.good}% 喜遇</b><b>{odds.bad}% 波折</b><b>{odds.quiet}% 平安</b>
      </div>
    </header>
    <div className="atlas-body">
      <p>每次用票走到终点都重新抽签，同一站可以多次触发。路过、原地停留、免费移动和被迫折返不抽奇遇。</p>
      <p>只有停在当前亮出城市卡的城市才收卡。新翻出的卡正好是你所在的城市，也能得分。</p>
      <EventList volume={.85}/>
    </div>
  </main>;
}
