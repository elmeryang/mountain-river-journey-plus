import type { PieceDef, PieceId } from '../game/types';

export const PIECES: PieceDef[] = [
  { id: 'terracotta', name: '兵马俑', accent: '#8C4A32' },
  { id: 'panda', name: '熊猫', accent: '#2C2C2C' },
  { id: 'bronze', name: '青铜大立人', accent: '#3E6B58' },
  { id: 'koi', name: '锦鲤', accent: '#C4452D' },
  { id: 'crane', name: '仙鹤', accent: '#4A6FA5' },
  { id: 'lion', name: '醒狮', accent: '#C9A227' },
];

export const PIECE_IDS: PieceId[] = PIECES.map((piece) => piece.id);

export function pieceById(id: PieceId): PieceDef {
  const found = PIECES.find((piece) => piece.id === id);
  if (!found) {
    throw new Error(`Unknown piece: ${id}`);
  }
  return found;
}
