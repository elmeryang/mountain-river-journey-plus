import { cityById } from '../data/cities';
import { TICKETS } from '../data/tickets';
import {
  applyGoChoice,
  pendingGoIndex,
  rollTwoDice,
  ticketsFromDice,
} from './dice';
import {
  eventOf,
  guangzhouNeighbors,
  makeNotice,
  replacePlayer,
  resolveChengdu,
  resolveChongqing,
  resolveDunhuang,
  resolveHarbin,
  resolveLhasa,
  shanghaiBonusTicket,
  stealTicket,
} from './events';
import { selectLocalFact } from './facts';
import { pathToCity, reachableCityIds } from './movement';
import { payPath } from './movement';
import { collectScoringCardsAlongPath } from './scoring';
import { arrivedAtOwnDestination, settleGame } from './settlement';
import { createInitialState, startGame } from './setup';

export { createInitialState, startGame };
import { applySafetyNetToPlayer } from './events';
import type {
  CityId,
  GameAction,
  GameState,
  PlayerState,
  Rng,
  TicketColor,
} from './types';

function currentPlayer(state: GameState): PlayerState {
  const player = state.players[state.currentPlayerIndex];
  if (!player) {
    throw new Error('No current player');
  }
  return player;
}

function withMoveOptions(state: GameState): GameState {
  const player = currentPlayer(state);
  return {
    ...state,
    phase: 'awaitMove',
    reachableCityIds: reachableCityIds(player),
    selectedPath: null,
    pendingGoIndex: null,
  };
}

function pushLog(state: GameState, line: string): GameState {
  return { ...state, log: [...state.log.slice(-40), line] };
}

function showFact(state: GameState, cityId: CityId, rng: Rng): GameState {
  const selected = selectLocalFact(cityId, state.shownFactIds, rng);
  return {
    ...state,
    shownFactIds: selected.shownFactIds,
    infoPopup: selected.popup,
  };
}

function beginSettlement(state: GameState): GameState {
  const result = settleGame(state.players);
  return {
    ...state,
    phase: 'settlement',
    settlement: result.settlement,
    winnerIds: result.winnerIds,
    reachableCityIds: [],
    selectedPath: null,
    dice: null,
  };
}

function advanceTurn(state: GameState): GameState {
  const players = state.players.map((player, index) => {
    if (index !== state.currentPlayerIndex) {
      return player;
    }
    return {
      ...player,
      frozenThisTurn: false,
      halfStepEdgeId: null,
    };
  });
  let nextIndex = (state.currentPlayerIndex + 1) % players.length;
  const notices = [...state.notices];
  for (let i = 0; i < players.length; i += 1) {
    const candidate = players[nextIndex];
    if (!candidate) {
      break;
    }
    if (candidate.skipNextTurn) {
      players[nextIndex] = { ...candidate, skipNextTurn: false };
      notices.push(makeNotice(`${candidate.name} 因拉萨事件跳过本轮。`));
      nextIndex = (nextIndex + 1) % players.length;
      continue;
    }
    break;
  }
  const nextPlayer = players[nextIndex];
  if (nextPlayer?.frozenNextTurn) {
    players[nextIndex] = {
      ...nextPlayer,
      frozenNextTurn: false,
      frozenThisTurn: true,
    };
    notices.push(
      makeNotice(`${nextPlayer.name} 本回合冰冻：每走一格需支付 2 张同色票。`),
    );
  }
  return {
    ...state,
    players,
    currentPlayerIndex: nextIndex,
    phase: 'awaitRoll',
    dice: null,
    pendingGoIndex: null,
    selectedPath: null,
    reachableCityIds: [],
    notices,
    turnSerial: state.turnSerial + 1,
  };
}

function afterLanding(
  state: GameState,
  landedCity: CityId,
  rng: Rng,
  fromMove: boolean,
): GameState {
  let next = state;
  let player = currentPlayer(next);
  if (arrivedAtOwnDestination(player)) {
    next = showFact(next, landedCity, rng);
    return beginSettlement(next);
  }

  const event = eventOf(landedCity);
  if (event === 'chengduDraw') {
    const notices = [...next.notices];
    player = resolveChengdu(player, rng, notices);
    next = { ...replacePlayer(next, player), notices };
  } else if (event === 'lhasaSkip') {
    const notices = [...next.notices];
    player = resolveLhasa(player, rng, notices);
    next = { ...replacePlayer(next, player), notices };
  } else if (event === 'chongqingDiscard') {
    const notices = [...next.notices];
    player = resolveChongqing(player, rng, notices);
    next = { ...replacePlayer(next, player), notices };
  } else if (event === 'harbinFreeze') {
    const notices = [...next.notices];
    player = resolveHarbin(player, rng, notices);
    next = { ...replacePlayer(next, player), notices };
  } else if (event === 'dunhuangSandstorm') {
    const notices = [...next.notices];
    player = resolveDunhuang(player, rng, notices);
    next = { ...replacePlayer(next, player), notices };
    if (arrivedAtOwnDestination(player)) {
      next = showFact(next, landedCity, rng);
      return beginSettlement(next);
    }
  } else if (event === 'shanghaiBonus') {
    next = showFact(next, landedCity, rng);
    return { ...next, phase: 'shanghaiBonus' };
  } else if (event === 'guangzhouFreeMove') {
    next = showFact(next, landedCity, rng);
    return {
      ...next,
      phase: 'guangzhouFreeMove',
      reachableCityIds: guangzhouNeighbors(player.cityId),
      selectedPath: null,
    };
  } else if (event === 'xianSteal') {
    next = showFact(next, landedCity, rng);
    return { ...next, phase: 'xianSteal' };
  }

  if (fromMove) {
    next = showFact(next, landedCity, rng);
  }
  return advanceTurn(next);
}

// Keep the actual journey separate from a tentative route. Turn changes,
// settlement and the Dunhuang return trip can all clear the selection.
function landed(state: GameState, path: CityId[], rng: Rng): GameState {
  const playerId = currentPlayer(state).id;
  const end = path.at(-1)!;
  const next = afterLanding(state, end, rng, true);
  const last = next.players[playerId]!.cityId;
  return {
    ...next,
    journey: {
      serial: (state.journey?.serial ?? 0) + 1, playerId,
      path: last === end ? path : [...path, last],
    },
  };
}

function applyMove(state: GameState, path: CityId[], rng: Rng): GameState {
  const player = currentPlayer(state);
  const paidHand = payPath(player, path);
  const destination = path[path.length - 1] as CityId;
  const previous = path[path.length - 2] as CityId;
  let moved: PlayerState = {
    ...player,
    hand: paidHand,
    previousCityId: previous,
    cityId: destination,
  };
  const notices = [...state.notices];
  moved = applySafetyNetToPlayer(moved, rng, notices);
  const collected = collectScoringCardsAlongPath(
    moved,
    path,
    state.scoringFaceUp,
    state.scoringDeck,
  );
  let next: GameState = {
    ...replacePlayer(state, collected.player),
    scoringFaceUp: collected.faceUp,
    scoringDeck: collected.deck,
    notices,
    scoringOverlay: collected.overlays[0] ?? null,
    selectedPath: path,
    reachableCityIds: [],
  };
  next = pushLog(
    next,
    `${player.name} 前往 ${cityById(destination).name}。`,
  );
  return landed(next, path, rng);
}

function grantRolledTickets(state: GameState, rng: Rng): GameState {
  if (!state.dice) {
    return state;
  }
  const gained = ticketsFromDice(state.dice);
  const player = currentPlayer(state);
  const updated = {
    ...player,
    hand: [...player.hand, ...gained],
  };
  const labels = gained.map((color) => TICKETS[color].label).join('、');
  let next = replacePlayer(state, updated);
  next = pushLog(next, `${player.name} 掷骰获得 ${labels} 票。`);
  next = withMoveOptions(next);
  void rng;
  return next;
}

export function reduceGame(
  state: GameState,
  action: GameAction,
  rng: Rng,
): GameState {
  switch (action.type) {
    case 'START_GAME':
      return startGame(rng, action.pieces);
    case 'RESTART':
      return createInitialState();
    case 'DISMISS_INFO':
      return { ...state, infoPopup: null };
    case 'DISMISS_SCORING':
      return { ...state, scoringOverlay: null };
    case 'DISMISS_NOTICE':
      return {
        ...state,
        notices: state.notices.filter((notice) => notice.id !== action.id),
      };
    case 'ROLL_DICE': {
      if (state.phase !== 'awaitRoll') {
        return state;
      }
      const dice = rollTwoDice(rng);
      const goIndex = pendingGoIndex(dice);
      const rolled: GameState = {
        ...state,
        dice,
        pendingGoIndex: goIndex,
        phase: goIndex === null ? state.phase : 'chooseGo',
      };
      if (goIndex === null) {
        return grantRolledTickets(rolled, rng);
      }
      return rolled;
    }
    case 'CHOOSE_GO_COLOR': {
      if (state.phase !== 'chooseGo' || !state.dice || state.pendingGoIndex === null) {
        return state;
      }
      const dice = applyGoChoice(state.dice, state.pendingGoIndex, action.color);
      const nextIndex = pendingGoIndex(dice);
      const next: GameState = {
        ...state,
        dice,
        pendingGoIndex: nextIndex,
        phase: nextIndex === null ? 'chooseGo' : 'chooseGo',
      };
      if (nextIndex === null) {
        return grantRolledTickets({ ...next, phase: 'awaitRoll' }, rng);
      }
      return next;
    }
    case 'SELECT_CITY': {
      if (state.phase === 'guangzhouFreeMove') {
        if (!state.reachableCityIds.includes(action.cityId)) {
          return state;
        }
        return {
          ...state,
          selectedPath: [currentPlayer(state).cityId, action.cityId],
        };
      }
      if (state.phase !== 'awaitMove') {
        return state;
      }
      const path = pathToCity(currentPlayer(state), action.cityId);
      if (!path) {
        return state;
      }
      return { ...state, selectedPath: path };
    }
    case 'CYCLE_OPTION': {
      if (state.phase === 'chooseGo') {
        return state;
      }
      const options =
        state.phase === 'awaitMove' || state.phase === 'guangzhouFreeMove'
          ? state.reachableCityIds
          : [];
      if (options.length === 0) {
        return state;
      }
      const currentTarget = state.selectedPath?.[state.selectedPath.length - 1];
      const currentIndex = currentTarget
        ? options.indexOf(currentTarget)
        : -1;
      const nextIndex =
        (currentIndex + action.direction + options.length) % options.length;
      const cityId = options[nextIndex] as CityId;
      return reduceGame(state, { type: 'SELECT_CITY', cityId }, rng);
    }
    case 'STAY': {
      if (state.phase !== 'awaitMove') {
        return state;
      }
      const player = currentPlayer(state);
      return advanceTurn(
        pushLog(state, `${player.name} 保留车票，停留在${cityById(player.cityId).name}。`),
      );
    }
    case 'CONFIRM': {
      if (state.phase === 'awaitRoll') {
        return reduceGame(state, { type: 'ROLL_DICE' }, rng);
      }
      if (state.phase === 'awaitMove') {
        if (!state.selectedPath || state.selectedPath.length < 2) {
          return state;
        }
        return applyMove(state, state.selectedPath, rng);
      }
      if (state.phase === 'guangzhouFreeMove') {
        if (!state.selectedPath || state.selectedPath.length < 2) {
          return reduceGame(state, { type: 'SKIP_FREE_MOVE' }, rng);
        }
        return reduceGame(
          state,
          { type: 'FREE_MOVE', cityId: state.selectedPath[1] as CityId },
          rng,
        );
      }
      if (state.phase === 'settlement') {
        return createInitialState();
      }
      return state;
    }
    case 'CHOOSE_BONUS_COLOR': {
      if (state.phase !== 'shanghaiBonus') {
        return state;
      }
      const notices = [...state.notices];
      const player = shanghaiBonusTicket(
        currentPlayer(state),
        action.color,
        notices,
      );
      return advanceTurn({ ...replacePlayer(state, player), notices });
    }
    case 'FREE_MOVE': {
      if (state.phase !== 'guangzhouFreeMove') {
        return state;
      }
      const player = currentPlayer(state);
      if (!guangzhouNeighbors(player.cityId).includes(action.cityId)) {
        return state;
      }
      const moved: PlayerState = {
        ...player,
        previousCityId: player.cityId,
        cityId: action.cityId,
      };
      const collected = collectScoringCardsAlongPath(
        moved,
        [player.cityId, action.cityId],
        state.scoringFaceUp,
        state.scoringDeck,
      );
      const notices = [...state.notices];
      notices.push(
        makeNotice(
          `${player.name} 使用广州免费一步，前往${cityById(action.cityId).name}。`,
        ),
      );
      const next: GameState = {
        ...replacePlayer(state, collected.player),
        scoringFaceUp: collected.faceUp,
        scoringDeck: collected.deck,
        scoringOverlay: collected.overlays[0] ?? state.scoringOverlay,
        notices,
        selectedPath: [player.cityId, action.cityId],
      };
      return landed(next, [player.cityId, action.cityId], rng);
    }
    case 'SKIP_FREE_MOVE': {
      if (state.phase !== 'guangzhouFreeMove') {
        return state;
      }
      return advanceTurn(state);
    }
    case 'STEAL': {
      if (state.phase !== 'xianSteal') {
        return state;
      }
      const thief = currentPlayer(state);
      const victim = state.players.find((player) => player.id === action.opponentId);
      if (!victim || victim.id === thief.id) {
        return state;
      }
      const notices = [...state.notices];
      const result = stealTicket(
        thief,
        victim,
        action.mostExpensive,
        rng,
        notices,
      );
      const players = state.players.map((player) => {
        if (player.id === result.thief.id) {
          return result.thief;
        }
        if (player.id === result.victim.id) {
          return result.victim;
        }
        return player;
      });
      return advanceTurn({ ...state, players, notices });
    }
    default:
      return state;
  }
}

export function createGameStore(rng: Rng) {
  let state = createInitialState();
  return {
    getState: () => state,
    dispatch: (action: GameAction) => {
      state = reduceGame(state, action, rng);
      return state;
    },
  };
}

export function simulateMatch(
  rng: Rng,
  chooseMove: (state: GameState) => GameAction,
  maxTurns = 400,
): GameState {
  let state = reduceGame(createInitialState(), { type: 'START_GAME' }, rng);
  let turns = 0;
  while (state.phase !== 'settlement' && turns < maxTurns) {
    if (state.infoPopup) {
      state = reduceGame(state, { type: 'DISMISS_INFO' }, rng);
    }
    if (state.scoringOverlay) {
      state = reduceGame(state, { type: 'DISMISS_SCORING' }, rng);
    }
    if (state.phase === 'awaitRoll') {
      state = reduceGame(state, { type: 'ROLL_DICE' }, rng);
    } else if (state.phase === 'chooseGo') {
      state = reduceGame(state, { type: 'CHOOSE_GO_COLOR', color: 'red' }, rng);
    } else if (state.phase === 'shanghaiBonus') {
      state = reduceGame(state, { type: 'CHOOSE_BONUS_COLOR', color: 'yellow' }, rng);
    } else if (state.phase === 'xianSteal') {
      const thief = currentPlayer(state);
      const victim = state.players.find((player) => player.id !== thief.id);
      if (!victim) {
        break;
      }
      state = reduceGame(
        state,
        { type: 'STEAL', opponentId: victim.id, mostExpensive: true },
        rng,
      );
    } else if (state.phase === 'guangzhouFreeMove' || state.phase === 'awaitMove') {
      if (state.selectedPath && state.selectedPath.length > 1) {
        state = reduceGame(state, { type: 'CONFIRM' }, rng);
      } else {
        state = reduceGame(state, chooseMove(state), rng);
      }
    } else {
      break;
    }
    turns += 1;
  }
  return state;
}

export type { TicketColor };
