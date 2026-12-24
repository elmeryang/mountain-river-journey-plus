import { cityById } from '../data/cities';
import { TICKETS } from '../data/tickets';
import { adjacentCities } from './movement';
import { pickOne } from './rng';
import {
  applyZeroHandSafetyNet,
  discardCheapestAtRandom,
  drawRandomTicket,
  mostExpensiveTickets,
} from './tickets';
import type {
  CityEventKind,
  CityId,
  GameState,
  Notice,
  PlayerState,
  Rng,
  TicketColor,
} from './types';

let noticeSerial = 0;

export function makeNotice(text: string): Notice {
  noticeSerial += 1;
  return { id: `notice-${noticeSerial}`, text };
}

export function resetNoticeSerial(): void {
  noticeSerial = 0;
}

export function eventOf(cityId: CityId): CityEventKind | undefined {
  return cityById(cityId).event;
}

export function applySafetyNetToPlayer(
  player: PlayerState,
  rng: Rng,
  notices: Notice[],
): PlayerState {
  const result = applyZeroHandSafetyNet(player, rng);
  if (result.drawn) {
    notices.push(
      makeNotice(
        `${player.name} 手牌见底，自动补得一张${TICKETS[result.drawn].label}票。`,
      ),
    );
  }
  return result.player;
}

export function applySafetyNetAll(
  players: PlayerState[],
  rng: Rng,
  notices: Notice[],
): PlayerState[] {
  return players.map((player) => applySafetyNetToPlayer(player, rng, notices));
}

export function grantTicket(
  player: PlayerState,
  color: TicketColor,
): PlayerState {
  return { ...player, hand: [...player.hand, color] };
}

export function resolveChengdu(
  player: PlayerState,
  rng: Rng,
  notices: Notice[],
): PlayerState {
  const drawn = drawRandomTicket(rng);
  notices.push(
    makeNotice(`${player.name} 在成都补得一张${TICKETS[drawn].label}票。`),
  );
  return grantTicket(player, drawn);
}

export function resolveLhasa(player: PlayerState, rng: Rng, notices: Notice[]): PlayerState {
  const drawn = drawRandomTicket(rng);
  notices.push(
    makeNotice(
      `${player.name} 抵达拉萨：跳过下一轮，并获得惩罚补偿（${TICKETS[drawn].label}票）。`,
    ),
  );
  return {
    ...grantTicket(player, drawn),
    skipNextTurn: true,
  };
}

export function resolveChongqing(
  player: PlayerState,
  rng: Rng,
  notices: Notice[],
): PlayerState {
  const result = discardCheapestAtRandom(player.hand, rng);
  if (!result.discarded) {
    notices.push(makeNotice(`${player.name} 在重庆无票可丢。`));
    return player;
  }
  notices.push(
    makeNotice(
      `${player.name} 在重庆随机丢弃一张最便宜的${TICKETS[result.discarded].label}票。`,
    ),
  );
  return applySafetyNetToPlayer({ ...player, hand: result.hand }, rng, notices);
}

export function resolveHarbin(player: PlayerState, rng: Rng, notices: Notice[]): PlayerState {
  const drawn = drawRandomTicket(rng);
  notices.push(
    makeNotice(
      `${player.name} 抵达哈尔滨：下一回合冰冻半步（每格需 2 张同色票），并获得冻伤补偿（${TICKETS[drawn].label}票）。该回合结束后解冻。`,
    ),
  );
  return {
    ...grantTicket(player, drawn),
    frozenNextTurn: true,
  };
}

export function resolveDunhuang(
  player: PlayerState,
  rng: Rng,
  notices: Notice[],
): PlayerState {
  const drawn = drawRandomTicket(rng);
  notices.push(
    makeNotice(
      `${player.name} 在敦煌遭遇沙尘暴，被送回${cityById(player.previousCityId).name}，并获得惩罚补偿（${TICKETS[drawn].label}票）。`,
    ),
  );
  return {
    ...grantTicket(player, drawn),
    cityId: player.previousCityId,
  };
}

export function stealTicket(
  thief: PlayerState,
  victim: PlayerState,
  mostExpensive: boolean,
  rng: Rng,
  notices: Notice[],
): { thief: PlayerState; victim: PlayerState } {
  if (victim.hand.length === 0) {
    notices.push(makeNotice(`${victim.name} 没有可偷的车票。`));
    return { thief, victim };
  }
  const pool = mostExpensive ? mostExpensiveTickets(victim.hand) : victim.hand;
  const stolen = pickOne(rng, pool);
  const nextVictimHand = [...victim.hand];
  const index = nextVictimHand.indexOf(stolen);
  nextVictimHand.splice(index, 1);
  notices.push(
    makeNotice(
      `${thief.name} 从 ${victim.name} 手中偷走一张${TICKETS[stolen].label}票${mostExpensive ? '（最贵）' : ''}。`,
    ),
  );
  const nextVictim = applySafetyNetToPlayer(
    { ...victim, hand: nextVictimHand },
    rng,
    notices,
  );
  return {
    thief: grantTicket(thief, stolen),
    victim: nextVictim,
  };
}

export function shanghaiBonusTicket(
  player: PlayerState,
  color: TicketColor,
  notices: Notice[],
): PlayerState {
  notices.push(
    makeNotice(`${player.name} 在上海多拿一张${TICKETS[color].label}票。`),
  );
  return grantTicket(player, color);
}

export function guangzhouNeighbors(cityId: CityId): CityId[] {
  return adjacentCities(cityId);
}

export function replacePlayer(state: GameState, player: PlayerState): GameState {
  return {
    ...state,
    players: state.players.map((item) => (item.id === player.id ? player : item)),
  };
}
