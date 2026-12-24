import { cityById } from '../data/cities';
import { pickOne } from './rng';
import type { CityId, InfoPopup, LocalFact, Rng } from './types';

export function remainingFacts(
  cityId: CityId,
  shownFactIds: Record<CityId, string[]>,
): LocalFact[] {
  const city = cityById(cityId);
  const shown = new Set(shownFactIds[cityId] ?? []);
  const unused = city.facts.filter((fact) => !shown.has(fact.id));
  return unused.length > 0 ? unused : city.facts;
}

export function selectLocalFact(
  cityId: CityId,
  shownFactIds: Record<CityId, string[]>,
  rng: Rng,
): { popup: InfoPopup; shownFactIds: Record<CityId, string[]> } {
  const pool = remainingFacts(cityId, shownFactIds);
  const fact = pickOne(rng, pool);
  const previous = shownFactIds[cityId] ?? [];
  const city = cityById(cityId);
  const nextShown =
    previous.length >= city.facts.length ? [fact.id] : [...previous, fact.id];
  return {
    popup: { cityId, fact },
    shownFactIds: { ...shownFactIds, [cityId]: nextShown },
  };
}

export function emptyShownFacts(cityIds: CityId[]): Record<CityId, string[]> {
  return Object.fromEntries(cityIds.map((id) => [id, []])) as unknown as Record<
    CityId,
    string[]
  >;
}
