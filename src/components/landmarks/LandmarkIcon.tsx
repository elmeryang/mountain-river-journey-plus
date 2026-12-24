import type { CityId } from '../../game/types';
import { cityById } from '../../data/cities';

interface Props {
  cityId: CityId;
  size?: number;
}

export function LandmarkIcon({ cityId, size = 22 }: Props) {
  const landmark = cityById(cityId).landmark;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      className="landmark-icon"
    >
      <LandmarkShape landmark={landmark} />
    </svg>
  );
}

function LandmarkShape({ landmark }: { landmark: string }) {
  switch (landmark) {
    case 'potala':
      return (
        <>
          <rect x="6" y="16" width="20" height="10" fill="#8C2F2F" />
          <rect x="10" y="10" width="12" height="8" fill="#F4E7C5" />
          <polygon points="16,4 22,10 10,10" fill="#C9A227" />
        </>
      );
    case 'tianshan':
      return <polygon points="4,24 12,8 18,18 24,6 30,24" fill="#6E8B74" />;
    case 'mogao':
      return (
        <>
          <rect x="5" y="12" width="22" height="14" fill="#C4A574" />
          <circle cx="11" cy="18" r="2" fill="#5C4033" />
          <circle cx="16" cy="18" r="2" fill="#5C4033" />
          <circle cx="21" cy="18" r="2" fill="#5C4033" />
        </>
      );
    case 'saltlake':
      return <ellipse cx="16" cy="18" rx="12" ry="6" fill="#D9EEF2" stroke="#4D6D82" />;
    case 'zhongshanbridge':
      return (
        <>
          <path d="M4 20 Q16 8 28 20" fill="none" stroke="#4D6D82" strokeWidth="2" />
          <rect x="4" y="20" width="24" height="3" fill="#8C4A32" />
        </>
      );
    case 'panda':
      return (
        <>
          <circle cx="16" cy="17" r="8" fill="#F4F1EA" stroke="#1E2421" />
          <circle cx="10" cy="10" r="3" fill="#1E2421" />
          <circle cx="22" cy="10" r="3" fill="#1E2421" />
        </>
      );
    case 'hongyadong':
      return (
        <>
          <rect x="7" y="10" width="18" height="16" fill="#8C4A32" />
          <rect x="10" y="13" width="4" height="4" fill="#F2D38A" />
          <rect x="18" y="13" width="4" height="4" fill="#F2D38A" />
        </>
      );
    case 'stoneforest':
      return (
        <>
          <polygon points="8,26 11,8 14,26" fill="#7A7568" />
          <polygon points="15,26 18,6 22,26" fill="#5F6B5A" />
        </>
      );
    case 'terracotta':
      return (
        <>
          <rect x="12" y="12" width="8" height="14" fill="#8C4A32" />
          <circle cx="16" cy="9" r="4" fill="#C4A574" />
        </>
      );
    case 'forbidden':
      return (
        <>
          <rect x="6" y="16" width="20" height="10" fill="#B83B2E" />
          <polygon points="16,6 28,16 4,16" fill="#C9A227" />
        </>
      );
    case 'sophia':
      return (
        <>
          <rect x="10" y="14" width="12" height="12" fill="#C45C4A" />
          <circle cx="16" cy="12" r="5" fill="#3E6B58" />
        </>
      );
    case 'palace':
      return (
        <>
          <rect x="7" y="15" width="18" height="11" fill="#B83B2E" />
          <polygon points="16,7 26,15 6,15" fill="#C9A227" />
        </>
      );
    case 'shaolin':
      return (
        <>
          <rect x="8" y="16" width="16" height="10" fill="#8C4A32" />
          <polygon points="16,8 24,16 8,16" fill="#5C4033" />
        </>
      );
    case 'yellowcrane':
      return (
        <>
          <rect x="12" y="10" width="8" height="16" fill="#C9A227" />
          <polygon points="16,4 22,10 10,10" fill="#B83B2E" />
        </>
      );
    case 'yuelu':
      return <polygon points="6,24 16,8 26,24" fill="#5F7F62" />;
    case 'mingwall':
      return <rect x="4" y="14" width="24" height="8" fill="#7A7568" />;
    case 'bund':
      return (
        <>
          <rect x="6" y="12" width="5" height="14" fill="#4D6D82" />
          <rect x="13" y="8" width="6" height="18" fill="#1E2421" />
          <rect x="21" y="14" width="5" height="12" fill="#8C4A32" />
        </>
      );
    case 'westlake':
      return <ellipse cx="16" cy="18" rx="11" ry="7" fill="#7BA3A8" />;
    case 'sanfang':
      return (
        <>
          <rect x="6" y="12" width="8" height="14" fill="#8C4A32" />
          <rect x="18" y="12" width="8" height="14" fill="#8C4A32" />
        </>
      );
    case 'cantontower':
      return <polygon points="16,4 20,26 12,26" fill="#B83B2E" />;
    case 'arcade':
      return (
        <>
          <rect x="5" y="12" width="22" height="12" fill="#C4A574" />
          <path d="M8 24 Q10 18 12 24 M16 24 Q18 18 20 24" fill="none" stroke="#5C4033" />
        </>
      );
    default:
      return <circle cx="16" cy="16" r="8" fill="#7D9A78" />;
  }
}
