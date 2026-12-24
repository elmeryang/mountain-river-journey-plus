import type { PieceId } from '../game/types';
import { pieceById } from '../data/pieces';

interface Props {
  pieceId: PieceId;
  size?: number;
}

export function PieceIcon({ pieceId, size = 36 }: Props) {
  const piece = pieceById(pieceId);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label={piece.name}
    >
      <circle cx="24" cy="24" r="22" fill="#FFF8EE" stroke={piece.accent} strokeWidth="2" />
      <PieceShape pieceId={pieceId} accent={piece.accent} />
    </svg>
  );
}

function PieceShape({ pieceId, accent }: { pieceId: PieceId; accent: string }) {
  switch (pieceId) {
    case 'terracotta':
      return (
        <>
          <circle cx="24" cy="16" r="6" fill="#C4A574" />
          <rect x="18" y="22" width="12" height="14" rx="2" fill={accent} />
        </>
      );
    case 'panda':
      return (
        <>
          <circle cx="24" cy="26" r="10" fill="#F7F3EA" stroke="#1E2421" />
          <circle cx="16" cy="16" r="4" fill="#1E2421" />
          <circle cx="32" cy="16" r="4" fill="#1E2421" />
          <circle cx="20" cy="25" r="2" fill="#1E2421" />
          <circle cx="28" cy="25" r="2" fill="#1E2421" />
        </>
      );
    case 'bronze':
      return (
        <>
          <rect x="20" y="14" width="8" height="20" fill={accent} />
          <circle cx="24" cy="12" r="5" fill="#C9A227" />
          <rect x="14" y="20" width="20" height="3" fill={accent} />
        </>
      );
    case 'koi':
      return (
        <>
          <ellipse cx="24" cy="24" rx="12" ry="7" fill={accent} />
          <polygon points="34,24 42,18 42,30" fill="#E0B000" />
          <circle cx="18" cy="22" r="1.5" fill="#FFF8EE" />
        </>
      );
    case 'crane':
      return (
        <>
          <ellipse cx="24" cy="26" rx="8" ry="10" fill="#F7F3EA" stroke={accent} />
          <polygon points="24,8 27,18 21,18" fill={accent} />
          <circle cx="24" cy="14" r="2" fill="#B83B2E" />
        </>
      );
    case 'lion':
      return (
        <>
          <circle cx="24" cy="24" r="11" fill={accent} />
          <circle cx="20" cy="22" r="2" fill="#1E2421" />
          <circle cx="28" cy="22" r="2" fill="#1E2421" />
          <rect x="18" y="28" width="12" height="3" fill="#B83B2E" />
        </>
      );
    default:
      return <circle cx="24" cy="24" r="8" fill={accent} />;
  }
}
