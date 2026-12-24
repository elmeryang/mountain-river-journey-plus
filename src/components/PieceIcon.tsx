import { pieceById } from '../data/pieces';
import type { PieceId } from '../game/types';

// Each cutout has a slightly different centre and baseline in the 1536 × 1024 atlas.
const origins: Record<PieceId, [number, number]> = {
  terracotta: [288, 489], panda: [765, 493], bronze: [1249, 488],
  koi: [289, 1002], crane: [757, 1003], lion: [1240, 1000],
};

export function PieceIcon({ pieceId, size = 48 }: { pieceId: PieceId; size?: number | string }) {
  const [center, base] = origins[pieceId];
  return (
    <svg className="piece" width={size} height={size}
      viewBox={`${center - 246} ${base - 492} 492 492`} role="img" aria-label={pieceById(pieceId).name}>
      <image href={`${import.meta.env.BASE_URL}art/travelers.webp`} width="1536" height="1024" />
    </svg>
  );
}
