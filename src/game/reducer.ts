import { openQuiz, resolveQuiz } from './quiz';
import { cityById } from '../data/cities';
import { findEdge } from '../data/edges';
import { TICKETS } from '../data/tickets';
import {
  applyGoChoice,
  pendingGoIndex,
  rollTwoDice,
  rollDie,
  ticketsFromDice,
} from './dice';
import { grantTicket, makeNotice, replacePlayer, applySafetyNetToPlayer } from './events';
import { discardRandomTicket } from './tickets';
import { drawEncounter, effects, story } from '../data/encounters';
import { selectLocalFact } from './facts';
import { adjacentCities, canTraversePath, pathToCity, payPath, reachableCityIds } from './movement';
import { collectScoringCardsAlongPath } from './scoring';
import { hasWon, settleGame } from './settlement';
import { createInitialState, startGame } from './setup';

export { createInitialState, startGame };
import type {
  CityId,
  DiceRoll,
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
    // A handoff always starts with every affordable destination available.
    routeHints: true, routeMessage: undefined,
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
  const players = [...state.players];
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
  return {
    ...state,
    players,
    currentPlayerIndex: nextIndex,
    bonusRemaining: undefined,
    phase: 'awaitRoll',
    dice: null,
    pendingGoIndex: null,
    selectedPath: null,
    reachableCityIds: [],
    notices,
    turnSerial: state.turnSerial + 1,
  };
}

function finishEncounter(state: GameState, rng: Rng): GameState {
  const event = state.encounter!;
  const player = currentPlayer(state);
  const { title, effect } = story(event);
  const next = pushLog({ ...state, encounter: null },
    `${player.name} · ${title} · ${effects[effect]}`);
  switch (effect) {
    case 'tickets':
      return { ...next, phase: 'shanghaiBonus', bonusRemaining: 2 };
    case 'adjacent':
    case 'ferry':
      return { ...next, phase: 'freeMove', reachableCityIds:
        effect === 'ferry' ? ['haikou'] : adjacentCities(player.cityId) };
    case 'back':
    case 'beijing':
      return applyMove(next, [player.cityId, effect === 'back' ? player.previousCityId : 'beijing'], rng, false);
    case 'discard': {
      const { hand, discarded } = discardRandomTicket(player.hand, rng);
      const result = replacePlayer(next, { ...player, hand });
      return advanceTurn(discarded ? pushLog(result, player.name + ' 丢了一张' + TICKETS[discarded].label + '票。') : result);
    }
    case 'rest':
      return advanceTurn(replacePlayer(next, { ...player, skipNextTurn: true }));
    case 'single':
    case 'short':
      return advanceTurn(replacePlayer(next, { ...player, restriction: effect }));
    case 'one':
    case 'two': {
      const updated = { ...player, eventPoints: player.eventPoints + (effect === 'one' ? 1 : 2) };
      const result = replacePlayer(next, updated);
      return hasWon(updated) ? beginSettlement(result) : advanceTurn(result);
    }
  }
}

function landed(state: GameState, path: CityId[], rng: Rng, paid: boolean): GameState {
  const player = currentPlayer(state);
  // Resolve the landing before asking the phone to play a story. Bonus trips
  // use their own journey serial, collect cards, and never draw another story.
  const next: GameState = {
    ...state, selectedPath: null, dice: null,
    journey: { serial: (state.journey?.serial ?? 0) + 1, playerId: player.id, path },
  };
  if (next.players.some(hasWon)) return beginSettlement(next);
  if (paid && !state.encounterCities.includes(player.cityId)) {
    const encounter = drawEncounter(player.cityId, rng);
    // Reserve it for the whole table on the draw, even if the animation is skipped.
    if (encounter) return {
      ...next, phase: 'encounter', encounter, infoPopup: null,
      encounterCities: [...state.encounterCities, player.cityId],
    };
  }
  return advanceTurn(showFact(next, player.cityId, rng));
}

function collectTrip(state:GameState, player:PlayerState, path:CityId[], rng:Rng):GameState {
  const cards=collectScoringCardsAlongPath(player,path,state.scoringFaceUp,state.scoringDeck,
    {players:state.players,rng});
  return {...state,players:cards.players,scoringFaceUp:cards.faceUp,scoringDeck:cards.deck,
    scoringOverlay:cards.overlays[0]??null,remainingScores:cards.overlays.slice(1)};
}

function applyMove(state: GameState, path: CityId[], rng: Rng, paid = true): GameState {
  const player = currentPlayer(state);
  const paidHand = paid ? payPath(player, path) : player.hand;
  const destination = path[path.length - 1] as CityId;
  const previous = path[path.length - 2] as CityId;
  let moved: PlayerState = {
    ...player,
    hand: paidHand,
    restriction: undefined,
    previousCityId: previous,
    cityId: destination,
  };
  const notices = [...state.notices];
  if (paid) moved = applySafetyNetToPlayer(moved, rng, notices);
  let next = collectTrip({...state,notices,selectedPath:path,reachableCityIds:[]},moved,path,rng);
  next = pushLog(
    next,
    `${player.name} 前往 ${cityById(destination).name}。`,
  );
  return landed(next, path, rng, paid);
}

function grantRolledTickets(state: GameState): GameState {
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
  return next;
}

export function reduceGame(
  state: GameState,
  action: GameAction,
  rng: Rng,
): GameState {
  if (action.type === 'BEGIN_QUIZ') return openQuiz(state,rng,action.now);
  if (action.type === 'ANSWER' || action.type === 'TIMEOUT') return resolveQuiz(state,action);
  if (state.quiz?.answer === null && action.type !== 'RESTART') return state;
  // Awards are presented before the landing event, handoff or final result.
  if (state.scoringOverlay && action.type !== 'DISMISS_SCORING' && action.type !== 'RESTART') return state;
  switch (action.type) {
    case 'START_GAME':
      return startGame(rng, action.pieces);
    case 'RESTART':
      return createInitialState();
    case 'DISMISS_INFO':
      return { ...state, infoPopup: null };
    case 'DISMISS_SCORING':
      return { ...state, quiz:undefined, scoringOverlay: state.remainingScores?.[0] ?? null,
        remainingScores: state.remainingScores?.slice(1) };
    case 'DISMISS_NOTICE':
      return {
        ...state,
        notices: state.notices.filter((notice) => notice.id !== action.id),
      };
    case 'ROLL_DICE': {
      if (state.phase !== 'awaitRoll') {
        return state;
      }
      const dice: DiceRoll = currentPlayer(state).restriction === 'single'
        ? { faces: [rollDie(rng)], chosen: [null, null] }
        : rollTwoDice(rng);
      const goIndex = pendingGoIndex(dice);
      const rolled: GameState = {
        ...state,
        infoPopup: null,
        dice,
        pendingGoIndex: goIndex,
        phase: goIndex === null ? state.phase : 'chooseGo',
      };
      if (goIndex === null) {
        return grantRolledTickets(rolled);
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
      };
      if (nextIndex === null) {
        return grantRolledTickets(next);
      }
      return next;
    }
    case 'TOGGLE_HINTS':
      return state.phase === 'awaitMove'
        ? { ...state, routeHints: !state.routeHints, routeMessage: undefined } : state;
    case 'UNDO_STOP': {
      if (state.phase !== 'awaitMove' || !state.selectedPath) return state;
      const path = state.selectedPath.slice(0, -1);
      return { ...state, selectedPath: path.length > 1 ? path : null, routeMessage: undefined };
    }
    case 'PLAN_STOP': {
      if (state.phase !== 'awaitMove') return state;
      const player = currentPlayer(state);
      const path = state.selectedPath ?? [player.cityId];
      const edge = findEdge(path.at(-1)!, action.cityId);
      if (!edge || path.includes(action.cityId)) return state;
      if (player.restriction === 'short' && path.length > 1) {
        return { ...state, routeMessage: '台风来袭，本轮限走一站' };
      }
      const left = path.length > 1 ? payPath(player, path) : player.hand;
      if (!left.includes(edge.color)) {
        return { ...state, routeMessage: '去' + cityById(action.cityId).name + '还缺一张' + TICKETS[edge.color].label + '票' };
      }
      return { ...state, selectedPath: [...path, action.cityId], routeMessage: undefined };
    }
    case 'SELECT_CITY': {
      if (state.phase === 'freeMove') {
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
      return { ...state, selectedPath: path, routeMessage: undefined };
    }
    case 'SELECT_ROUTE': {
      const path=action.path;
      if (state.phase!=='awaitMove' || !state.selectedPath || path.at(-1)!==state.selectedPath.at(-1) ||
          path.length>state.reachableCityIds.length+1 || new Set(path).size!==path.length ||
          !canTraversePath(currentPlayer(state),path)) return state;
      return {...state, selectedPath:[...path], routeMessage:undefined};
    }
    case 'CYCLE_OPTION': {
      if (state.phase === 'chooseGo') {
        return state;
      }
      if (state.phase === 'awaitMove' && !state.routeHints) {
        // Keyboard arrows change only the last leg of a manual route.
        const player = currentPlayer(state);
        const prefix = state.selectedPath?.slice(0, -1) ?? [player.cityId];
        const options = adjacentCities(prefix.at(-1)!).filter(id =>
          !prefix.includes(id) && canTraversePath(player, [...prefix, id]));
        if (!options.length) return state;
        const last = state.selectedPath?.at(-1);
        const i = last ? options.indexOf(last) : action.direction === 1 ? -1 : 0;
        const city = options[(i + action.direction + options.length) % options.length]!;
        return { ...state, selectedPath: [...prefix, city], routeMessage: undefined };
      }
      const options =
        state.phase === 'awaitMove' || state.phase === 'freeMove'
          ? state.reachableCityIds
          : [];
      if (options.length === 0) {
        return state;
      }
      const currentTarget = state.selectedPath?.[state.selectedPath.length - 1];
      const currentIndex = currentTarget
        ? options.indexOf(currentTarget)
        : action.direction === 1 ? -1 : 0;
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
      const rested = {...player,restriction:undefined};
      const next = state.scoringFaceUp.includes(player.cityId)
        ? collectTrip(state,rested,[player.cityId],rng) : replacePlayer(state,rested);
      if (next.players.some(hasWon)) return beginSettlement(next);
      return advanceTurn(pushLog(next,`${player.name} 保留车票，停留在${cityById(player.cityId).name}。`));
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
      if (state.phase === 'freeMove') {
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
    case 'FINISH_ENCOUNTER':
      if (state.phase !== 'encounter' || !state.encounter || state.journey?.serial !== action.serial) return state;
      return finishEncounter(state, rng);
    case 'CHOOSE_BONUS_COLOR': {
      if (state.phase !== 'shanghaiBonus') return state;
      const next = replacePlayer(state, grantTicket(currentPlayer(state), action.color));
      return state.bonusRemaining === 2 ? { ...next, bonusRemaining: 1 } : advanceTurn(next);
    }
    case 'FREE_MOVE': {
      if (state.phase !== 'freeMove' || !state.reachableCityIds.includes(action.cityId)) return state;
      return applyMove(state, [currentPlayer(state).cityId, action.cityId], rng, false);
    }
    case 'SKIP_FREE_MOVE': {
      if (state.phase !== 'freeMove') {
        return state;
      }
      return advanceTurn(state);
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
    while (state.scoringOverlay) {
      state = reduceGame(state, { type: 'DISMISS_SCORING' }, rng);
    }
    if (state.phase === 'awaitRoll') {
      state = reduceGame(state, { type: 'ROLL_DICE' }, rng);
    } else if (state.phase === 'chooseGo') {
      state = reduceGame(state, { type: 'CHOOSE_GO_COLOR', color: 'red' }, rng);
    } else if (state.phase === 'encounter') {
      state = reduceGame(state, { type: 'FINISH_ENCOUNTER', serial: state.journey!.serial }, rng);
    } else if (state.phase === 'shanghaiBonus') {
      state = reduceGame(state, { type: 'CHOOSE_BONUS_COLOR', color: 'yellow' }, rng);
    } else if (state.phase === 'freeMove' || state.phase === 'awaitMove') {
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
