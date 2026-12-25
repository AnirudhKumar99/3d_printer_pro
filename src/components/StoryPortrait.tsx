import type {
  CharacterId,
  PortraitMood,
} from '../config/customerPersonas';
import type { IntroSceneVisualKey } from '../config/storyConfig';

interface StoryPortraitProps {
  characterId?: CharacterId;
  speaker?: CharacterId;
  mood?: PortraitMood;
  className?: string;
}

/**
 * Renders any cast portrait (9 characters × 4 moods) directly from the shared
 * SVG symbol sprite sheet (`src/assets/sprites/charactersSprite.svg`).
 */
export function StoryPortrait({
  characterId,
  speaker,
  mood = 'neutral',
  className = 'w-14 h-14',
}: StoryPortraitProps) {
  const id = characterId ?? speaker ?? 'gus';
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <use href={`#portrait-${id}-${mood}`} />
    </svg>
  );
}

/**
 * Lightweight SVG comic vignette artworks for each of the 4 Intro Storyboard panels.
 */
export function IntroPanelArtwork({
  sceneVisual,
  className = 'w-full h-36 sm:h-44',
}: {
  sceneVisual: IntroSceneVisualKey;
  className?: string;
}) {
  switch (sceneVisual) {
    case 'keys_to_garage':
      return (
        <svg viewBox="0 0 360 150" className={className} aria-hidden="true">
          <rect x="4" y="4" width="352" height="142" rx="14" fill="#0f172a" stroke="#334155" strokeWidth="2" />
          {/* Garage roller door & mystery crates */}
          <rect x="24" y="20" width="130" height="106" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
          <line x1="30" y1="40" x2="148" y2="40" stroke="#334155" strokeWidth="2" />
          <line x1="30" y1="58" x2="148" y2="58" stroke="#334155" strokeWidth="2" />
          <line x1="30" y1="76" x2="148" y2="76" stroke="#334155" strokeWidth="2" />
          {/* Mystery crates in corner */}
          <polygon points="165,92 195,78 225,92 195,106" fill="#d97706" />
          <polygon points="165,92 195,106 195,128 165,114" fill="#b45309" />
          <polygon points="195,106 225,92 225,114 195,128" fill="#92400e" />
          <circle cx="195" cy="92" r="5" fill="#fbbf24" fillOpacity="0.4" />
          {/* Shiny brass garage key */}
          <g transform="translate(246, 44) rotate(-18)">
            <circle cx="18" cy="22" r="14" fill="none" stroke="#fbbf24" strokeWidth="5" />
            <rect x="30" y="19" width="46" height="7" rx="3" fill="#fbbf24" />
            <rect x="58" y="26" width="5" height="9" rx="1.5" fill="#f59e0b" />
            <rect x="68" y="26" width="5" height="12" rx="1.5" fill="#f59e0b" />
          </g>
        </svg>
      );

    case 'the_setup':
      return (
        <svg viewBox="0 0 360 150" className={className} aria-hidden="true">
          <rect x="4" y="4" width="352" height="142" rx="14" fill="#0f172a" stroke="#334155" strokeWidth="2" />
          {/* Old wall fuse box */}
          <rect x="42" y="28" width="66" height="84" rx="6" fill="#334155" stroke="#64748b" strokeWidth="2" />
          <polygon points="78,42 66,64 76,64 72,82 88,58 77,58" fill="#fbbf24" />
          <text x="75" y="102" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="800">800W</text>
          {/* Lone starter printer silhouette */}
          <g transform="translate(148, 22)">
            <rect x="8" y="84" width="76" height="22" rx="4" fill="#334155" stroke="#f97316" strokeWidth="2" />
            <rect x="16" y="16" width="8" height="68" fill="#475569" />
            <rect x="68" y="16" width="8" height="68" fill="#475569" />
            <rect x="14" y="12" width="64" height="8" rx="2" fill="#f97316" />
            <rect x="38" y="34" width="16" height="14" rx="2" fill="#fb923c" />
            <polygon points="43,48 49,48 46,56" fill="#fbbf24" />
          </g>
          {/* Last PLA spool */}
          <g transform="translate(274, 62)">
            <circle cx="24" cy="24" r="22" fill="#083344" stroke="#22d3ee" strokeWidth="4" />
            <circle cx="24" cy="24" r="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
            <text x="24" y="60" textAnchor="middle" fill="#67e8f9" fontSize="10" fontWeight="800">1 SPOOL</text>
          </g>
        </svg>
      );

    case 'the_rival_flyer':
      return (
        <svg viewBox="0 0 360 150" className={className} aria-hidden="true">
          <rect x="4" y="4" width="352" height="142" rx="14" fill="#090d1f" stroke="#4f46e5" strokeWidth="2" />
          {/* Tilted glossy MegaPrint flyer */}
          <g transform="translate(64, 14) rotate(-2)">
            <rect x="0" y="0" width="232" height="118" rx="10" fill="#eef2ff" stroke="#818cf8" strokeWidth="2.5" />
            <rect x="0" y="0" width="232" height="34" rx="10" fill="#312e81" />
            <text x="116" y="23" textAnchor="middle" fill="#f8fafc" fontSize="16" fontWeight="900" letterSpacing="1">
              MEGAPRINT EXPRESS
            </text>
            <text x="116" y="58" textAnchor="middle" fill="#1e1b4b" fontSize="13" fontWeight="800">
              DELIVERY IN 7–10 BUSINESS DAYS!
            </text>
            <rect x="48" y="68" width="136" height="18" rx="9" fill="#4f46e5" />
            <text x="116" y="80" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="800">
              CORPORATE TIER PRICING
            </text>
            <text x="116" y="104" textAnchor="middle" fill="#64748b" fontSize="7.5" fontWeight="700">
              *fees, rush handling, box fees &amp; small-part surcharges apply
            </text>
          </g>
        </svg>
      );

    case 'fine_print':
      return (
        <svg viewBox="0 0 360 150" className={className} aria-hidden="true">
          <rect x="4" y="4" width="352" height="142" rx="14" fill="#082f49" stroke="#22d3ee" strokeWidth="2" />
          {/* Isometric glowing floor highlight */}
          <polygon points="180,26 286,76 180,126 74,76" fill="#0f172a" stroke="#22d3ee" strokeWidth="2.2" />
          <polygon points="180,42 252,76 180,110 108,76" fill="#164e63" fillOpacity="0.45" />
          <text x="180" y="74" textAnchor="middle" fill="#f8fafc" fontSize="24" fontWeight="900" letterSpacing="1.5">
            FINE <tspan fill="#22d3ee">PRINT</tspan>
          </text>
          <text x="180" y="92" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="800" letterSpacing="1.5">
            GARAGE WORKSHOP
          </text>
        </svg>
      );
  }
}

export function ExpoTrophyIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M18 14 H46 V28 C46 38 40 44 32 44 C24 44 18 38 18 28 Z" fill="#fbbf24" stroke="#fef08a" strokeWidth="2" />
      <path d="M18 18 H10 C10 28 14 32 19 32" fill="none" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M46 18 H54 C54 28 50 32 45 32" fill="none" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="28" y="44" width="8" height="8" fill="#d97706" />
      <rect x="20" y="52" width="24" height="6" rx="2" fill="#b45309" />
      <polygon points="32,20 34.5,25.5 40.5,26.2 36,30.2 37.2,36 32,33 26.8,36 28,30.2 23.5,26.2 29.5,25.5" fill="#0f172a" />
    </svg>
  );
}
