import { SCORING_CARDS, scoringCard } from '../data/scoringCards';
import { cityById } from '../data/cities';
import type { CityId } from '../game/types';

export function PostcardArt({ id }: { id: CityId }) {
  const n = SCORING_CARDS.findIndex(card => card.cityId === id);
  const sheet = Math.floor(n / 9);
  const size = sheet === 2 ? 2 : 3;
  const tile = n % 9;
  const step = 100 / (size - 1);
  return <span className="postcard-art" aria-hidden="true">
    <span style={{
      backgroundImage:'url(' + import.meta.env.BASE_URL + 'art/postcards-' + sheet + '.webp)',
      backgroundSize: size * 100 + '%',
      backgroundPosition: (tile % size) * step + '% ' + Math.floor(tile / size) * step + '%',
    }}/>
  </span>;
}

interface Props {
  cities: CityId[];
  onInspect?: (id: CityId) => void;
}

export function PublicCards({ cities, onInspect }: Props) {
  return (
    <section className="postcards" aria-label="公开风物卡">
      <h3>风物卡 <small>{onInspect ? '点开听介绍' : '路过即可收集'}</small></h3>
      <div>
        {cities.map(id => {
          const name = cityById(id).name;
          const card = scoringCard(id)!;
          const face = <>
            <span className="coin">{card.points}</span>
            <PostcardArt id={id} />
            <strong>{name}</strong>
          </>;
          return onInspect
            ? <button className="postcard" key={id} onClick={() => onInspect(id)}
                aria-label={name + '风物卡，' + card.points + '分，查看介绍'}>{face}</button>
            : <article className="postcard" key={id}>{face}</article>;
        })}
        {!cities.length && '已收齐'}
      </div>
    </section>
  );
}
