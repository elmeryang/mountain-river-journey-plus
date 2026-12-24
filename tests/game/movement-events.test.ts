import { findReachablePaths, payPath, reachableCityIds } from '../../src/game/movement';
import {
  resolveChengdu,
  resolveChongqing,
  resolveDunhuang,
  resolveHarbin,
  resolveLhasa,
  shanghaiBonusTicket,
  stealTicket,
} from '../../src/game/events';
import { selectLocalFact, emptyShownFacts } from '../../src/game/facts';
import { collectScoringCardsAlongPath } from '../../src/game/scoring';
import { destinationBonus, settleGame } from '../../src/game/settlement';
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
    const stolen = stealTicket(
      player({ id: 0, hand: ['red'] }),
      player({ id: 1, name: '旅人二', hand: ['black', 'blue'] }),
      true,
      () => 0,
      notices,
    );
    expect(stolen.thief.hand).toContain('black');
    expect(stolen.victim.hand.length).toBeGreaterThan(0);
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

  it('gives closer destinations a higher Beijing bonus', () => {
    expect(destinationBonus('zhengzhou')).toBeGreaterThan(destinationBonus('lhasa'));
    const settled = settleGame([
      player({ id: 0, destinationId: 'zhengzhou', hand: ['black'] }),
      player({ id: 1, destinationId: 'lhasa', hand: ['red'] }),
    ]);
    expect(settled.settlement).toHaveLength(2);
    expect(settled.winnerIds.length).toBeGreaterThan(0);
  });
});
