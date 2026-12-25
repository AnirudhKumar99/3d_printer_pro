import type {
  CharacterId,
  DialogueMood,
  IntroSceneVisualKey,
} from '../config/storyConfig';

interface StoryPortraitProps {
  speaker: CharacterId;
  mood?: DialogueMood;
  className?: string;
}

function renderMouth(mood: DialogueMood, stroke: string) {
  switch (mood) {
    case 'happy':
      return <path d="M34 52 Q40 58 46 52" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />;
    case 'smug':
      return <path d="M34 53 Q41 55 47 50" fill="none" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />;
    case 'shock':
      return <ellipse cx="40" cy="53" rx="3.4" ry="4" fill={stroke} />;
    default:
      return <path d="M35 53 Q40 55 45 53" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />;
  }
}

function renderBrows(mood: DialogueMood, stroke: string) {
  switch (mood) {
    case 'shock':
      return (
        <>
          <path d="M29 36 Q33 33 37 36" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M43 36 Q47 33 51 36" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case 'smug':
      return (
        <>
          <line x1="29" y1="38" x2="37" y2="36.5" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M43 36 Q47 33.5 51 36" fill="none" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />
        </>
      );
    default:
      return (
        <>
          <line x1="29" y1="37" x2="37" y2="37" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
          <line x1="43" y1="37" x2="51" y2="37" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" />
        </>
      );
  }
}

/**
 * Cohesive editorial inline SVG portraits (`viewBox="0 0 80 80"`) for all 5 Season 1 cast members.
 */
export function StoryPortrait({ speaker, mood = 'neutral', className = 'w-14 h-14' }: StoryPortraitProps) {
  switch (speaker) {
    case 'gus':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="2" y="2" width="76" height="76" rx="16" fill="#1e293b" stroke="#fbbf24" strokeWidth="2.2" />
          {/* Cozy cardigan & scarf */}
          <path d="M16 76 Q18 58 40 58 Q62 58 64 76 Z" fill="#92400e" />
          <path d="M32 58 L40 69 L48 58 Z" fill="#fbbf24" />
          {/* Head */}
          <circle cx="40" cy="42" r="16" fill="#fde68a" />
          {/* Messy gray cap/tuft */}
          <path d="M23 36 Q24 20 40 20 Q56 20 57 36 Z" fill="#475569" />
          <path d="M22 33 L58 31 L54 36 L24 36 Z" fill="#64748b" />
          <path d="M26 39 Q28 35 31 39" fill="none" stroke="#e2e8f0" strokeWidth="2.4" strokeLinecap="round" />
          {/* Round glasses */}
          <circle cx="33" cy="43" r="5" fill="none" stroke="#1e293b" strokeWidth="1.9" />
          <circle cx="47" cy="43" r="5" fill="none" stroke="#1e293b" strokeWidth="1.9" />
          <line x1="38" y1="43" x2="42" y2="43" stroke="#1e293b" strokeWidth="1.8" />
          <circle cx="33" cy="43" r="1.5" fill="#0f172a" />
          <circle cx="47" cy="43" r="1.5" fill="#0f172a" />
          {/* Mustache & smile */}
          <path d="M32 49 Q40 46 48 49" fill="none" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
          {renderMouth(mood, '#78350f')}
        </svg>
      );

    case 'nora':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="2" y="2" width="76" height="76" rx="16" fill="#082f49" stroke="#22d3ee" strokeWidth="2.2" />
          {/* High ponytail */}
          <path d="M52 24 Q66 20 62 42 Q56 38 51 32 Z" fill="#0f172a" />
          {/* Jacket */}
          <path d="M16 76 Q18 58 40 58 Q62 58 64 76 Z" fill="#0e7490" />
          <path d="M34 58 L40 67 L46 58 Z" fill="#22d3ee" />
          {/* Head */}
          <circle cx="40" cy="43" r="15.5" fill="#fed7aa" />
          {/* Hair + safety goggles perched on forehead */}
          <path d="M24 38 Q25 21 41 21 Q55 21 56 38 Q48 31 40 32 Q31 31 24 38 Z" fill="#1e293b" />
          <rect x="26" y="24" width="12" height="7" rx="3" fill="#22d3ee" fillOpacity="0.45" stroke="#67e8f9" strokeWidth="1.6" />
          <rect x="42" y="24" width="12" height="7" rx="3" fill="#22d3ee" fillOpacity="0.45" stroke="#67e8f9" strokeWidth="1.6" />
          <line x1="38" y1="27.5" x2="42" y2="27.5" stroke="#67e8f9" strokeWidth="1.6" />
          {renderBrows(mood, '#1e293b')}
          <circle cx="33" cy="43" r="1.8" fill="#0f172a" />
          <circle cx="47" cy="43" r="1.8" fill="#0f172a" />
          {renderMouth(mood, '#7c2d12')}
        </svg>
      );

    case 'hank':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="2" y="2" width="76" height="76" rx="16" fill="#1e293b" stroke="#fb923c" strokeWidth="2.2" />
          {/* Work shirt + wrench collar badge */}
          <path d="M16 76 Q18 58 40 58 Q62 58 64 76 Z" fill="#334155" />
          <rect x="26" y="61" width="7" height="10" rx="1.5" fill="#fb923c" />
          <circle cx="29.5" cy="64" r="1.8" fill="#0f172a" />
          {/* Square jaw head */}
          <rect x="24" y="27" width="32" height="33" rx="12" fill="#fdba74" />
          {/* Electrician cap */}
          <path d="M23 33 Q24 19 40 19 Q56 19 57 33 Z" fill="#c2410c" />
          <polygon points="22,32 60,30 57,35 23,35" fill="#fb923c" />
          {/* Thick deadpan eyebrows */}
          <line x1="28" y1="38" x2="37" y2="38.5" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
          <line x1="43" y1="38.5" x2="52" y2="38" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
          <circle cx="33" cy="43" r="1.7" fill="#0f172a" />
          <circle cx="47" cy="43" r="1.7" fill="#0f172a" />
          {renderMouth(mood, '#7c2d12')}
        </svg>
      );

    case 'bea':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="2" y="2" width="76" height="76" rx="16" fill="#064e3b" stroke="#34d399" strokeWidth="2.2" />
          {/* Top bun */}
          <circle cx="40" cy="18" r="8" fill="#cbd5e1" />
          {/* Cozy sweater + pearls */}
          <path d="M16 76 Q18 58 40 58 Q62 58 64 76 Z" fill="#047857" />
          <circle cx="35" cy="61" r="2.2" fill="#f8fafc" />
          <circle cx="40" cy="63" r="2.2" fill="#f8fafc" />
          <circle cx="45" cy="61" r="2.2" fill="#f8fafc" />
          {/* Head */}
          <circle cx="40" cy="42" r="15.5" fill="#fde68a" />
          <path d="M24 39 Q25 22 40 22 Q55 22 56 39 Q48 31 40 31 Q32 31 24 39 Z" fill="#e2e8f0" />
          {/* Warm half-moon glasses */}
          <path d="M28 43 Q33 47 38 43" fill="none" stroke="#1e293b" strokeWidth="2" />
          <path d="M42 43 Q47 47 52 43" fill="none" stroke="#1e293b" strokeWidth="2" />
          <circle cx="33" cy="42" r="1.6" fill="#0f172a" />
          <circle cx="47" cy="42" r="1.6" fill="#0f172a" />
          {renderBrows(mood, '#64748b')}
          {renderMouth(mood, '#78350f')}
        </svg>
      );

    case 'sterling':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="2" y="2" width="76" height="76" rx="16" fill="#1e1b4b" stroke="#818cf8" strokeWidth="2.2" />
          {/* Crisp suit & MegaPrint blue tie */}
          <path d="M16 76 Q18 58 40 58 Q62 58 64 76 Z" fill="#0f172a" />
          <polygon points="34,58 40,71 46,58" fill="#e2e8f0" />
          <polygon points="38,59 42,59 41,72 39,72" fill="#38bdf8" />
          {/* Head */}
          <circle cx="40" cy="42" r="15.5" fill="#fed7aa" />
          {/* Slicked-back hair */}
          <path d="M24 36 Q26 19 44 19 Q56 20 56 35 Q48 28 36 29 Q28 30 24 36 Z" fill="#312e81" />
          {/* Indoor sunglasses */}
          <rect x="26" y="38" width="13" height="8" rx="2.5" fill="#020617" stroke="#818cf8" strokeWidth="1.4" />
          <rect x="41" y="38" width="13" height="8" rx="2.5" fill="#020617" stroke="#818cf8" strokeWidth="1.4" />
          <line x1="39" y1="41" x2="41" y2="41" stroke="#818cf8" strokeWidth="1.6" />
          <line x1="28" y1="40" x2="34" y2="44" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.6" />
          <line x1="43" y1="40" x2="49" y2="44" stroke="#38bdf8" strokeWidth="1.2" strokeOpacity="0.6" />
          {renderBrows(mood, '#1e1b4b')}
          {renderMouth(mood, '#7c2d12')}
        </svg>
      );
  }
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
