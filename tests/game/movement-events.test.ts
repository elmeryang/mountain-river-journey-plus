import { findReachablePaths, payPath, reachableCityIds } from '../../src/game/movement';
import {
  resolveChengdu,
  resolveChongqing,
  resolveDunhuang,
  resolveHarbin,
  resolveLhasa,
  shanghaiBonusTicket,
} from '../../src/game/events';
import { selectLocalFact, emptyShownFacts } from '../../src/game/facts';
import { collectScoringCardsAlongPath } from '../../src/game/scoring';
import { WIN_SCORE, scorePlayer, hasWon, settleGame } from '../../src/game/settlement';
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
    frozenNextTurn: false,
    frozenThisTurn: false,
    halfStepEdgeId: null,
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

  it('doubles ticket cost while frozen', () => {
    const frozen = player({ hand: ['yellow'], frozenThisTurn: true });
    expect(reachableCityIds(frozen)).not.toContain('xian');
    const thawedEnough = player({ hand: ['yellow', 'yellow'], frozenThisTurn: true });
    expect(reachableCityIds(thawedEnough)).toContain('xian');
  });

  it('resolves fixed city events', () => {
    const notices: { id: string; text: string }[] = [];
    expect(resolveChengdu(player(), () => 0, notices).hand).toContain('red');
    expect(resolveLhasa(player(), () => 0, notices).skipNextTurn).toBe(true);
    expect(resolveHarbin(player(), () => 0, notices).frozenNextTurn).toBe(true);
    expect(resolveChongqing(player({ hand: ['red', 'black'] }), () => 0, notices).hand).toEqual([
      'black',
    ]);
    const sand = resolveDunhuang(
      player({ cityId: 'dunhuang', previousCityId: 'lanzhou' }),
      () => 0,
      notices,
    );
    expect(sand.cityId).toBe('lanzhou');
    expect(shanghaiBonusTicket(player(), 'green', notices).hand).toContain('green');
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

  it('collects scoring cards when passing through', () => {
    const result = collectScoringCardsAlongPath(
      player(),
      ['beijing', 'zhengzhou'],
      ['zhengzhou', 'wuhan', 'xian'],
      ['nanjing'],
    );
    expect(result.player.scoringCards).toContain('zhengzhou');
    expect(result.faceUp).toContain('nanjing');
    expect(result.overlays).toHaveLength(1);
  });

  it('requires arrival and the point target even if a rival has a higher score', () => {
    const almost = player({cityId:'shanghai',scoringCards:['urumqi','lhasa','xian']});
    expect(scorePlayer(almost).total).toBe(WIN_SCORE-1);
    expect(hasWon(almost)).toBe(false);
    const winner = {...almost, scoringCards:[...almost.scoringCards, 'nanjing' as const]};
    const rival = player({id:1, scoringCards:['urumqi','lhasa','xian','dunhuang']});
    expect(scorePlayer(winner).total).toBe(WIN_SCORE);
    expect(scorePlayer(rival).total).toBeGreaterThan(WIN_SCORE);
    expect(hasWon(rival)).toBe(false);
    expect(settleGame([rival, winner]).winnerIds).toEqual([winner.id]);
    expect(scorePlayer({...almost, hand:[]})).toEqual(scorePlayer(almost));
  });
});
