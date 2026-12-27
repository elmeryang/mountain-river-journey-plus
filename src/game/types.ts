import type { Quiz, QuizAction } from './quiz';
import type { Encounter } from '../data/encounters';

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
  | 'tianjin'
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
  | 'haikou'
  | 'taiwan'
  | 'hongkong'
  | 'macau'
  | 'shijiazhuang'
  | 'taiyuan'
  | 'jinan'
  | 'hefei'
  | 'xining'
  | 'hami'
  | 'korla'
  | 'zhangye'
  | 'chamdo'
  | 'nyingchi'
  | 'lijiang'
  | 'xichang'
  | 'guiyang'
  | 'nanning'
  | 'nanchang'
  | 'yantai'
  | 'yining'
  | 'kashgar'
  | 'hotan'
  | 'shigatse'
  | 'xiamen'
  | 'zhangjiakou'
  | 'hohhot'
  | 'yinchuan'
  | 'qiqihar'
  | 'hulunbuir'
  | 'changchun'
  | 'hanzhong'
  | 'yichang';

export interface TicketDef {
  color: TicketColor;
  label: string;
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
  eventPoints: number;
  quizPoints?: number;
  restriction?: 'single' | 'short';
}

export type GamePhase =
  | 'setup'
  | 'awaitRoll'
  | 'chooseGo'
  | 'awaitMove'
  | 'shanghaiBonus'
  | 'freeMove'
  | 'encounter'
  | 'settlement';

export interface DiceRoll {
  faces: [DieFace] | [DieFace, DieFace];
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
  waiting?: number[];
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
  scoringPoints: number;
  eventPoints: number;
  quizPoints?: number;
  destinationPoints: number;
  total: number;
}

export interface GameState {
  quiz?: Quiz;
  asked?: Partial<Record<CityId,number[]>>;
  phase: GamePhase;
  encounter: Encounter | null;
  bonusRemaining?: 1 | 2;
  players: PlayerState[];
  currentPlayerIndex: number;
  scoringFaceUp: CityId[];
  scoringDeck: CityId[];
  shownFactIds: Record<CityId, string[]>;
  dice: DiceRoll | null;
  pendingGoIndex: 0 | 1 | null;
  selectedPath: CityId[] | null;
  routeHints: boolean;
  routeMessage?: string;
  remainingScores?: ScoringOverlay[];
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
  | QuizAction
  | { type: 'START_GAME'; pieces?: PieceId[] }
  | { type: 'ROLL_DICE' }
  | { type: 'CHOOSE_GO_COLOR'; color: TicketColor }
  | { type: 'TOGGLE_HINTS' }
  | { type: 'UNDO_STOP' }
  | { type: 'PLAN_STOP'; cityId: CityId }
  | { type: 'SELECT_CITY'; cityId: CityId }
  | { type: 'SELECT_ROUTE'; path: CityId[] }
  | { type: 'CYCLE_OPTION'; direction: 1 | -1 }
  | { type: 'CONFIRM' }
  | { type: 'STAY' }
  | { type: 'FINISH_ENCOUNTER'; serial: number }
  | { type: 'CHOOSE_BONUS_COLOR'; color: TicketColor }
  | { type: 'FREE_MOVE'; cityId: CityId }
  | { type: 'SKIP_FREE_MOVE' }
  | { type: 'DISMISS_INFO' }
  | { type: 'DISMISS_SCORING' }
  | { type: 'DISMISS_NOTICE'; id: string }
  | { type: 'RESTART' };

export type Rng = () => number;
