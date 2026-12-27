import { SCORING_CARDS, scoringCard } from '../data/scoringCards';
import { cityById } from '../data/cities';
import type { CityId } from '../game/types';

// The two coastal sheets leave their last tile unused.
const tiles = [9, 9, 3, 3, 4].flatMap((count, sheet) =>
  Array.from({ length: count }, (_, tile) => ({ sheet, tile, size: sheet < 2 ? 3 : 2 })),
);

export function PostcardArt({ id }: { id: CityId }) {
  const n = SCORING_CARDS.findIndex(card => card.cityId === id);
  const { sheet, tile, size } = tiles[n]!;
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
    <section className="postcards" aria-label="公开城市卡">
      <h3>城市卡 <small>{onInspect ? '点开听介绍' : '停在此城收卡'}</small></h3>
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
                aria-label={name + '城市卡，' + card.points + '分，查看介绍'}>{face}</button>
            : <article className="postcard" key={id}>{face}</article>;
        })}
        {!cities.length && '已收齐'}
      </div>
    </section>
  );
}
