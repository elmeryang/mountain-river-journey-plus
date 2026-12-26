import { useEffect } from 'react';
import { cityById } from '../data/cities';
import { ENCOUNTERS, effects, story, type Encounter } from '../data/encounters';
import { narrate, prepareLine } from '../audio/encounter';
import { Showers } from './Showers';
import { Particles } from './Particles';
import './encounter.css';

interface Props {
  event: Encounter;
  moving: boolean;
  volume: number;
  serial: number;
  finish?: (serial: number) => void;
}

export function EncounterCard({ event: { cityId, outcome }, moving, volume, serial, finish }: Props) {
  const { tile } = ENCOUNTERS[cityId];
  const { title, line, effect } = story({ cityId, outcome });
  const painted=tile<9;
  const art=import.meta.env.BASE_URL+'art/'+(painted?'events-'+outcome:'cities/'+cityId)+'.webp';
  useEffect(() => {
    const pending = volume && prepareLine(cityId + '-' + outcome);
    if (moving) {
      const image = new Image();
      image.src = art;
      return;
    }
    // Only the game host advances the turn, even when muted.
    const start = performance.now();
    const advance = () => finish?.(serial);
    let timer = window.setTimeout(advance, pending ? 9800 : 7150);
    const stop = narrate({cityId, outcome}, volume, () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(advance, Math.max(720, 5400 - (performance.now() - start)));
    });
    return () => { window.clearTimeout(timer); stop?.(); };
  }, [cityId, outcome, moving, volume, serial, finish, art]);
  if (moving) return null;
  return <div className="encounter-stage" data-outcome={outcome} data-city={cityId}>
    <Showers kind={outcome} />
    <div className="story-seal" aria-hidden="true">
      <small>{cityById(cityId).name}</small>{outcome === 'good' ? '喜遇' : '波折'}
    </div>
    <article className="encounter-card" role="status" aria-live="polite">
      <Particles event={{cityId, outcome}} />
      <div className="encounter-art" aria-hidden="true">
        {painted ? <div style={{backgroundImage: 'url(' + art + ')',
          backgroundPosition: (tile % 3) * 50 + '% ' + Math.floor(tile / 3) * 50 + '%'}} /> :
          <div className="story-model"><img src={art} alt=""/></div>}
        {Array.from({length: 22}, (_, i) => <i key={i} style={{
          left: ((i * 37) % 103) + '%', animationDelay: (-i * .23) + 's',
          animationDuration: (1.6 + (i % 7) * .4) + 's',
        }} />)}
        <span>{cityById(cityId).name}</span>
      </div>
      <div className="encounter-caption">
        <small>山 河 奇 遇</small>
        <h2>{title}</h2>
        <p>{line}</p>
        <b>{effects[effect]}</b>
      </div>
    </article>
    {finish && <button className="skip-story" onClick={() => finish(serial)}>跳过动画 ›</button>}
  </div>;
}
