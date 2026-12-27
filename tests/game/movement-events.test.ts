import { findReachablePaths, payPath, reachableCityIds } from '../../src/game/movement';
import { selectLocalFact, emptyShownFacts } from '../../src/game/facts';
import { collectScoringCardsAlongPath } from '../../src/game/scoring';
import { WIN_SCORE, scorePlayer, hasWon, settleGame } from '../../src/game/settlement';
import { TICKET_COLORS } from '../../src/data/tickets';
import { shortestHops } from '../../src/game/graph';
import { CITY_IDS } from '../../src/data/cities';
import type { PlayerState } from '../../src/game/types';

function player(partial: Partial<PlayerState> = {}): PlayerState {
  return {
    id: 0,
    name: '旅人一',
    pieceId: 'terracotta',
    cityId: 'beijing',
    previousCityId: 'beijing',
    destinationId: 'shanghai',
    hand: ['yellow', 'blue', 'red'],
    scoringCards: [],
    skipNextTurn: false,
    eventPoints: 0,
    ...partial,
  };
}

describe('movement events facts scoring settlement', () => {
  it('finds multi-step reachable paths and pays tickets', () => {
    const hero = player({ hand: ['yellow', 'red'] });
    const paths = findReachablePaths(hero);
    expect(paths.some((item) => item.cityId === 'xian')).toBe(true);
    expect(reachableCityIds(hero).length).toBeGreaterThan(0);
    const paid = payPath(hero, ['beijing', 'xian']);
    expect(paid).toEqual(['red']);
  });

  it('finds shortest affordable routes even with many saved tickets on the expanded board', () => {
    const hero = player({ hand: Array(14).fill(TICKET_COLORS).flat() });
    const paths = findReachablePaths(hero);
    expect(new Set(paths.map(p => p.cityId)).size).toBe(CITY_IDS.length - 1);
    for (const { path, cityId } of paths) {
      expect(path.length - 1).toBe(shortestHops(hero.cityId, cityId));
      expect(new Set(path).size).toBe(path.length);
      expect(payPath(hero, path)).toHaveLength(hero.hand.length - path.length + 1);
    }
  });

  it('enforces the typhoon limit in both planning and payment', () => {
    const hero = player({ restriction:'short', hand: ['green', 'purple'] });
    expect(reachableCityIds(hero)).toEqual(['tianjin']);
    expect(() => payPath(hero, ['beijing','tianjin','nanjing'])).toThrow();
    expect(payPath(hero, ['beijing','tianjin'])).toEqual(['purple']);
  });

  it('does not repeat city facts until exhausted', () => {
    let shown = emptyShownFacts(CITY_IDS);
    const seen = new Set<string>();
    for (let i = 0; i < 4; i += 1) {
      const result = selectLocalFact('beijing', shown, () => 0);
      shown = result.shownFactIds;
      seen.add(result.popup.fact.id);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('collects the endpoint card and leaves the intermediate city in play', () => {
    const result = collectScoringCardsAlongPath(
      player({cityId:'wuhan'}),
      ['beijing', 'zhengzhou', 'wuhan'],
      ['zhengzhou', 'wuhan', 'xian'],
      ['nanjing'],
    );
    expect(result.player.scoringCards).toEqual(['wuhan']);
    expect(result.faceUp).toContain('zhengzhou');
    expect(result.faceUp).toContain('nanjing');
    expect(result.overlays).toHaveLength(1);
  });

  it('requires arrival and the point target even if a rival has a higher score', () => {
    const almost = player({cityId:'shanghai',scoringCards:['urumqi','lhasa','xian','dunhuang']});
    expect(scorePlayer(almost).total).toBe(WIN_SCORE-1);
    expect(hasWon(almost)).toBe(false);
    const winner = {...almost, scoringCards:[...almost.scoringCards, 'nanjing' as const]};
    const rival = player({id:1, scoringCards:['urumqi','lhasa','xian','dunhuang','kunming']});
    expect(scorePlayer(winner).total).toBe(WIN_SCORE);
    expect(scorePlayer(rival).total).toBeGreaterThan(WIN_SCORE);
    expect(hasWon(rival)).toBe(false);
    expect(settleGame([rival, winner]).winnerIds).toEqual([winner.id]);
    expect(scorePlayer({...almost, hand:[]})).toEqual(scorePlayer(almost));
  });
});
