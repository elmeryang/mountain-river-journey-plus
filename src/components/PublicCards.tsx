import { scoringCard } from '../data/scoringCards';
import { cityById } from '../data/cities';
import type { CityId } from '../game/types';
import { LandmarkIcon } from './landmarks/LandmarkIcon';

export function PublicCards({ cities }: { cities: CityId[] }) {
  return (
    <section className="postcards">
      <h3>风物卡 <small>路过即可收集</small></h3>
      <div>
        {cities.map(id => (
          <article className="postcard" key={id}>
            <span className="coin">{scoringCard(id)?.points}</span>
            <LandmarkIcon cityId={id} size={54} />
            <strong>{cityById(id).name}</strong>
          </article>
        ))}
        {!cities.length && '已收齐'}
      </div>
    </section>
  );
}
