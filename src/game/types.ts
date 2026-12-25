export type TicketColor = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'black';

export type DieFace = TicketColor | 'go';

export type FactCategory = '美食' | '地貌' | '历史' | '方言';

export type ElevationBand = 'plateau' | 'highland' | 'central' | 'coast';

export type PieceId =
  | 'terracotta'
  | 'panda'
  | 'bronze'
  | 'koi'
  | 'crane'
  | 'lion';

export type CityId =
  | 'beijing'
  | 'harbin'
  | 'shenyang'
  | 'zhengzhou'
  | 'wuhan'
  | 'changsha'
  | 'xian'
  | 'lanzhou'
  | 'chengdu'
  | 'chongqing'
  | 'kunming'
  | 'lhasa'
  | 'urumqi'
  | 'dunhuang'
  | 'golmud'
  | 'shanghai'
  | 'nanjing'
  | 'hangzhou'
  | 'fuzhou'
  | 'guangzhou'
  | 'haikou';

export type CityEventKind =
  | 'shanghaiBonus'
  | 'guangzhouFreeMove'
  | 'chengduDraw'
  | 'lhasaSkip'
  | 'chongqingDiscard'
  | 'harbinFreeze'
  | 'dunhuangSandstorm'
  | 'xianSteal';

export interface TicketDef {
  color: TicketColor;
  label: string;
  value: number;
  hex: string;
  ink: string;
}

export interface PieceDef {
  id: PieceId;
  name: string;
  accent: string;
}

export interface LocalFact {
  id: string;
  category: FactCategory;
  text: string;
}

export interface CityDef {
  id: CityId;
  name: string;
  x: number;
  y: number;
  elevation: number;
  band: ElevationBand;
  landmark: string;
  event?: CityEventKind;
  facts: LocalFact[];
}

export interface EdgeDef {
  id: string;
  from: CityId;
  to: CityId;
  color: TicketColor;
}

export interface ScoringCardDef {
  cityId: CityId;
  points: number;
  title: string;
  blurb: string;
}

export interface PlayerState {
  id: number;
  name: string;
  pieceId: PieceId;
  cityId: CityId;
  previousCityId: CityId;
  destinationId: CityId;
  hand: TicketColor[];
  scoringCards: CityId[];
  skipNextTurn: boolean;
  frozenNextTurn: boolean;
  frozenThisTurn: boolean;
  halfStepEdgeId: string | null;
}

export type GamePhase =
  | 'setup'
  | 'awaitRoll'
  | 'chooseGo'
  | 'awaitMove'
  | 'shanghaiBonus'
  | 'guangzhouFreeMove'
  | 'xianSteal'
  | 'settlement';

export interface DiceRoll {
  faces: [DieFace, DieFace];
  chosen: [TicketColor | null, TicketColor | null];
}

export interface Notice {
  id: string;
  text: string;
}

export interface InfoPopup {
  cityId: CityId;
  fact: LocalFact;
}

export interface ScoringOverlay {
  cityId: CityId;
  playerId: number;
  points: number;
  title: string;
  blurb: string;
}

export interface ScoreBreakdown {
  playerId: number;
  name: string;
  pieceId: PieceId;
  destinationId: CityId;
  scoringPoints: number;
  handPoints: number;
  destinationBonus: number;
  total: number;
  scoringCards: CityId[];
  hand: TicketColor[];
}

export interface GameState {
  phase: GamePhase;
  players: PlayerState[];
  currentPlayerIndex: number;
  scoringFaceUp: CityId[];
  scoringDeck: CityId[];
  shownFactIds: Record<CityId, string[]>;
  dice: DiceRoll | null;
  pendingGoIndex: 0 | 1 | null;
  selectedPath: CityId[] | null;
  reachableCityIds: CityId[];
  notices: Notice[];
  infoPopup: InfoPopup | null;
  scoringOverlay: ScoringOverlay | null;
  settlement: ScoreBreakdown[] | null;
  winnerIds: number[];
  turnSerial: number;
  journey?: Journey;
  log: string[];
}

export interface Journey {
  serial: number;
  playerId: number;
  path: CityId[];
}

export type GameAction =
  | { type: 'START_GAME'; pieces?: PieceId[] }
  | { type: 'ROLL_DICE' }
  | { type: 'CHOOSE_GO_COLOR'; color: TicketColor }
  | { type: 'SELECT_CITY'; cityId: CityId }
  | { type: 'CYCLE_OPTION'; direction: 1 | -1 }
  | { type: 'CONFIRM' }
  | { type: 'STAY' }
  | { type: 'CHOOSE_BONUS_COLOR'; color: TicketColor }
  | { type: 'FREE_MOVE'; cityId: CityId }
  | { type: 'SKIP_FREE_MOVE' }
  | { type: 'STEAL'; opponentId: number; mostExpensive: boolean }
  | { type: 'DISMISS_INFO' }
  | { type: 'DISMISS_SCORING' }
  | { type: 'DISMISS_NOTICE'; id: string }
  | { type: 'RESTART' };

export type Rng = () => number;
