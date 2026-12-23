import type { CustomBlueprintId, OrderId } from '../config/gameConfig';

export interface ItemIconProps {
  itemId: OrderId;
  /** Optional fixed pixel size. Omit (or pass `'full'`) to fluidly fill the parent container. */
  size?: number | 'full';
  className?: string;
}

/**
 * Distinct, high-contrast geometric SVG definitions for every 3D printed item.
 * Tight square viewBoxes ensure icons fill their frames evenly across all screen sizes.
 * Shared visually with Phaser pickup textures in `src/game/textures.ts`.
 */
function renderGeometricSvg(itemId: OrderId, size: number | 'full', className: string) {
  const sizeProps = size === 'full' ? {} : { width: size, height: size };
  const svgClass = size === 'full' ? `w-full h-full block shrink-0 ${className}` : `shrink-0 ${className}`;

  switch (itemId) {
    case 'cable_clip':
      // Arched U-clamp clip with cable notch (cyan/blue accent)
      return (
        <svg viewBox="4 3 56 56" {...sizeProps} className={svgClass} aria-hidden="true">
          {/* Flat adhesive mounting base */}
          <polygon points="8,44 56,44 58,52 6,52" fill="#0369a1" />
          <polygon points="8,44 32,44 32,52 6,52" fill="#0284c7" />
          {/* Arched U-clamp body */}
          <path
            d="M14 44 L14 26 Q14 12 32 12 Q50 12 50 26 L50 44 L40 44 L40 27 Q40 21 32 21 Q24 21 24 27 L24 44 Z"
            fill="#38bdf8"
          />
          {/* Top-left bright bevel highlight */}
          <path
            d="M14 44 L14 26 Q14 12 32 12 L32 21 Q24 21 24 27 L24 44 Z"
            fill="#7dd3fc"
          />
          {/* Dark recessed inner cable notch */}
          <path
            d="M24 44 L24 28 Q24 21 32 21 Q40 21 40 28 L40 44 Z"
            fill="#0f172a"
          />
          {/* Top entry slit showing it snaps a cable */}
          <rect x="29" y="10" width="6" height="12" rx="2" fill="#0f172a" />
          {/* Crisp rim gleam */}
          <path
            d="M16 25 Q16 15 28 14"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'mini_planter':
      // Low-poly geometric pot with tiny green sprout
      return (
        <svg viewBox="6 5 52 52" {...sizeProps} className={svgClass} aria-hidden="true">
          {/* Sprout stem */}
          <path d="M32 30 L32 18" stroke="#16a34a" strokeWidth="3.5" strokeLinecap="round" />
          {/* Left bright green leaf */}
          <path d="M32 22 Q18 18 17 8 Q29 8 32 22 Z" fill="#4ade80" />
          <path d="M32 22 Q24 16 17 8" stroke="#15803d" strokeWidth="1.2" fill="none" />
          {/* Right vibrant green leaf */}
          <path d="M32 20 Q46 16 47 7 Q35 7 32 20 Z" fill="#22c55e" />
          {/* Dark soil top */}
          <ellipse cx="32" cy="30" rx="16" ry="4.5" fill="#1e293b" />
          {/* Faceted rim collar */}
          <polygon points="13,28 51,28 49,35 15,35" fill="#0d9488" />
          <polygon points="13,28 32,28 32,35 15,35" fill="#2dd4bf" />
          {/* Tapered low-poly pot body */}
          <polygon points="16,35 48,35 42,56 22,56" fill="#0f766e" />
          <polygon points="16,35 32,35 32,56 22,56" fill="#14b8a6" />
          {/* Geometric diagonal facet */}
          <polygon points="16,35 32,43 22,56" fill="#34d399" />
          <polygon points="48,35 32,43 42,56" fill="#115e59" />
          {/* Top rim highlight */}
          <line x1="14" y1="29" x2="32" y2="29" stroke="#99f6e4" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'phone_stand':
      // Angled desktop phone cradle/stand (purple/indigo accent)
      return (
        <svg viewBox="5 5 54 54" {...sizeProps} className={svgClass} aria-hidden="true">
          {/* Heavy flat desktop base */}
          <polygon points="10,48 54,48 56,55 8,55" fill="#3730a3" />
          <polygon points="10,48 34,48 34,55 8,55" fill="#4f46e5" />
          {/* Angled support spine */}
          <polygon points="22,48 38,20 46,23 31,48" fill="#4338ca" />
          {/* Backrest cradle plate */}
          <polygon points="24,10 44,10 34,45 14,45" fill="#6366f1" />
          <polygon points="24,10 36,10 26,45 14,45" fill="#818cf8" />
          {/* Dark front phone screen silhouette / recess */}
          <polygon points="26,14 40,14 32,40 18,40" fill="#0f172a" />
          <polygon points="27,16 38,16 35,26 24,26" fill="#a5b4fc" fillOpacity="0.32" />
          {/* Charging cable pass-through notch */}
          <rect x="21" y="38" width="8" height="7" rx="2" fill="#0f172a" />
          {/* Bottom lip ledge holding phone */}
          <polygon points="11,42 36,42 38,48 13,48" fill="#a5b4fc" />
          {/* Specular edge */}
          <line x1="24" y1="11" x2="43" y2="11" stroke="#e0e7ff" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'car_phone_mount':
      // Vent-clip grip bracket with side arms (amber/orange accent)
      return (
        <svg viewBox="5 7 54 54" {...sizeProps} className={svgClass} aria-hidden="true">
          {/* Rear vent clip prong */}
          <polygon points="25,44 39,44 42,56 22,56" fill="#334155" />
          <polygon points="25,44 32,44 32,56 22,56" fill="#475569" />
          {/* Center ball-joint neck */}
          <rect x="28" y="34" width="8" height="12" rx="2" fill="#d97706" />
          {/* Left amber grip arm */}
          <polygon points="8,18 19,18 19,38 11,42 8,36" fill="#fbbf24" />
          <polygon points="8,24 14,24 14,34 8,34" fill="#fef08a" />
          {/* Right orange grip arm */}
          <polygon points="45,18 56,18 56,36 53,42 45,38" fill="#f97316" />
          <polygon points="50,24 56,24 56,34 50,34" fill="#fdba74" />
          {/* Center dark clamping bracket */}
          <polygon points="18,12 46,12 46,42 18,42" fill="#1e293b" stroke="#f59e0b" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Diagonal inner sheen */}
          <polygon points="21,15 43,15 21,36" fill="#334155" />
          {/* Center lock dial */}
          <circle cx="32" cy="27" r="6" fill="#f59e0b" />
          <circle cx="32" cy="27" r="2.8" fill="#0f172a" />
          {/* Bottom cradle feet */}
          <rect x="18" y="40" width="9" height="5" rx="1.5" fill="#fbbf24" />
          <rect x="37" y="40" width="9" height="5" rx="1.5" fill="#f97316" />
        </svg>
      );

    case 'drone_frame':
      // Symmetrical quadcopter X-frame with 4 motor rings (rose/red accent)
      return (
        <svg viewBox="2 2 60 60" {...sizeProps} className={svgClass} aria-hidden="true">
          {/* 4 symmetrical X-frame arms */}
          <line x1="14" y1="14" x2="50" y2="50" stroke="#475569" strokeWidth="6.5" strokeLinecap="round" />
          <line x1="50" y1="14" x2="14" y2="50" stroke="#334155" strokeWidth="6.5" strokeLinecap="round" />
          <line x1="14" y1="14" x2="50" y2="50" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.45" />
          {/* 4 rose/red motor guard rings */}
          <circle cx="14" cy="14" r="9" fill="#0f172a" stroke="#fb7185" strokeWidth="3.5" />
          <circle cx="14" cy="14" r="3" fill="#fda4af" />
          <circle cx="50" cy="14" r="9" fill="#0f172a" stroke="#f43f5e" strokeWidth="3.5" />
          <circle cx="50" cy="14" r="3" fill="#fb7185" />
          <circle cx="14" cy="50" r="9" fill="#0f172a" stroke="#f43f5e" strokeWidth="3.5" />
          <circle cx="14" cy="50" r="3" fill="#fb7185" />
          <circle cx="50" cy="50" r="9" fill="#0f172a" stroke="#e11d48" strokeWidth="3.5" />
          <circle cx="50" cy="50" r="3" fill="#f43f5e" />
          {/* Central octagonal flight-controller hub */}
          <polygon points="24,20 40,20 44,24 44,40 40,44 24,44 20,40 20,24" fill="#1e293b" stroke="#fb7185" strokeWidth="2" />
          {/* Bright rose top canopy diamond */}
          <polygon points="32,24 40,32 32,40 24,32" fill="#f43f5e" />
          <polygon points="32,24 40,32 32,32 24,32" fill="#fda4af" />
          {/* Center camera dot */}
          <circle cx="32" cy="32" r="2.6" fill="#0f172a" />
        </svg>
      );

    case 'custom_bracket':
      return (
        <svg viewBox="8 8 48 48" {...sizeProps} className={svgClass} aria-hidden="true">
          <polygon points="14,14 28,14 28,38 50,38 50,50 14,50" fill="#06b6d4" />
          <polygon points="14,14 28,14 28,22 14,22" fill="#67e8f9" />
          <polygon points="28,38 50,38 50,44 28,44" fill="#22d3ee" />
          <polygon points="14,14 19,14 19,50 14,50" fill="#a5f3fc" fillOpacity="0.55" />
          <polygon points="28,26 40,38 28,38" fill="#0891b2" />
          <circle cx="21" cy="21" r="2.6" fill="#0f172a" />
          <circle cx="42" cy="44" r="2.6" fill="#0f172a" />
        </svg>
      );

    case 'custom_gearbox':
      return (
        <svg viewBox="6 6 52 52" {...sizeProps} className={svgClass} aria-hidden="true">
          <circle cx="32" cy="32" r="20" fill="#0284c7" />
          <circle cx="32" cy="32" r="15" fill="#38bdf8" />
          <circle cx="32" cy="32" r="10" fill="#0f172a" />
          <circle cx="32" cy="32" r="4.5" fill="#bae6fd" />
          <circle cx="32" cy="23" r="3" fill="#7dd3fc" />
          <circle cx="24" cy="37" r="3" fill="#7dd3fc" />
          <circle cx="40" cy="37" r="3" fill="#7dd3fc" />
          <rect x="29" y="8" width="6" height="5" rx="1" fill="#7dd3fc" />
          <rect x="29" y="51" width="6" height="5" rx="1" fill="#0369a1" />
          <rect x="8" y="29" width="5" height="6" rx="1" fill="#7dd3fc" />
          <rect x="51" y="29" width="5" height="6" rx="1" fill="#0369a1" />
        </svg>
      );

    case 'custom_enclosure':
      return (
        <svg viewBox="8 8 48 48" {...sizeProps} className={svgClass} aria-hidden="true">
          <polygon points="32,10 52,20 32,30 12,20" fill="#fcd34d" />
          <polygon points="12,20 32,30 32,52 12,42" fill="#f59e0b" />
          <polygon points="32,30 52,20 52,42 32,52" fill="#b45309" />
          <circle cx="42" cy="35" r="4.5" fill="#0f172a" />
          <circle cx="42" cy="35" r="2.2" fill="#38bdf8" />
          <line x1="25" y1="18" x2="35" y2="23" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
          <line x1="30" y1="15" x2="40" y2="20" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'custom_drone_pod':
      return (
        <svg viewBox="8 10 48 44" {...sizeProps} className={svgClass} aria-hidden="true">
          <path d="M12 43 Q19 16 37 16 L53 28 Q48 44 30 46 Z" fill="#f43f5e" />
          <path d="M12 43 Q19 16 37 16 L33 31 L12 43 Z" fill="#fda4af" />
          <path d="M33 31 L53 28 Q48 44 30 46 Z" fill="#be123c" />
          <polygon points="35,23 47,29 41,34 32,29" fill="#0f172a" />
          <line x1="36" y1="25" x2="44" y2="29" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}

export interface BlueprintIconProps {
  blueprintId: CustomBlueprintId;
  size?: number | 'full';
  className?: string;
}

/**
 * Wireframe .STL Blueprint SVG icons for CAD Workstation, Printer Custom tab, and .STL orders.
 * Matches `src/assets/sprites/icon_stl_*.svg` in Phaser.
 */
export function BlueprintIcon({ blueprintId, size = 'full', className = '' }: BlueprintIconProps) {
  const sizeProps = size === 'full' ? {} : { width: size, height: size };
  const svgClass = size === 'full' ? `w-full h-full block shrink-0 ${className}` : `shrink-0 ${className}`;

  switch (blueprintId) {
    case 'stl_bracket':
      return (
        <svg viewBox="4 4 56 56" {...sizeProps} className={svgClass} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="10" fill="#082f49" stroke="#22d3ee" strokeWidth="2" strokeDasharray="4 3" />
          <line x1="18" y1="12" x2="18" y2="52" stroke="#0e7490" strokeWidth="1" />
          <line x1="32" y1="12" x2="32" y2="52" stroke="#0e7490" strokeWidth="1" />
          <line x1="46" y1="12" x2="46" y2="52" stroke="#0e7490" strokeWidth="1" />
          <line x1="12" y1="24" x2="52" y2="24" stroke="#0e7490" strokeWidth="1" />
          <line x1="12" y1="40" x2="52" y2="40" stroke="#0e7490" strokeWidth="1" />
          <polygon points="16,18 28,18 28,36 48,36 48,48 16,48" fill="#22d3ee" fillOpacity="0.16" stroke="#67e8f9" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="16" y1="36" x2="28" y2="48" stroke="#22d3ee" strokeWidth="1.5" />
          <circle cx="22" cy="24" r="2.2" fill="none" stroke="#a5f3fc" strokeWidth="1.6" />
          <circle cx="40" cy="42" r="2.2" fill="none" stroke="#a5f3fc" strokeWidth="1.6" />
        </svg>
      );

    case 'stl_gearbox':
      return (
        <svg viewBox="4 4 56 56" {...sizeProps} className={svgClass} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="10" fill="#082f49" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 3" />
          <line x1="12" y1="32" x2="52" y2="32" stroke="#0e7490" strokeWidth="1" />
          <line x1="32" y1="12" x2="32" y2="52" stroke="#0e7490" strokeWidth="1" />
          <circle cx="32" cy="32" r="15" fill="#38bdf8" fillOpacity="0.15" stroke="#7dd3fc" strokeWidth="2.4" strokeDasharray="5 3" />
          <circle cx="32" cy="32" r="9" fill="none" stroke="#38bdf8" strokeWidth="2" />
          <circle cx="32" cy="32" r="3.5" fill="none" stroke="#bae6fd" strokeWidth="1.8" />
          <line x1="32" y1="13" x2="32" y2="17" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="32" y1="47" x2="32" y2="51" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="13" y1="32" x2="17" y2="32" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="47" y1="32" x2="51" y2="32" stroke="#bae6fd" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'stl_enclosure':
      return (
        <svg viewBox="4 4 56 56" {...sizeProps} className={svgClass} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="10" fill="#271c09" stroke="#f59e0b" strokeWidth="2" strokeDasharray="4 3" />
          <line x1="12" y1="24" x2="52" y2="24" stroke="#78350f" strokeWidth="1" />
          <line x1="12" y1="40" x2="52" y2="40" stroke="#78350f" strokeWidth="1" />
          <polygon points="32,14 48,22 48,42 32,50 16,42 16,22" fill="#f59e0b" fillOpacity="0.16" stroke="#fcd34d" strokeWidth="2.3" strokeLinejoin="round" />
          <polyline points="16,22 32,30 48,22" fill="none" stroke="#fbbf24" strokeWidth="2" />
          <line x1="32" y1="30" x2="32" y2="50" stroke="#fbbf24" strokeWidth="2" />
          <circle cx="40" cy="36" r="2.5" fill="none" stroke="#fde68a" strokeWidth="1.8" />
        </svg>
      );

    case 'stl_drone_pod':
      return (
        <svg viewBox="4 4 56 56" {...sizeProps} className={svgClass} aria-hidden="true">
          <rect x="6" y="6" width="52" height="52" rx="10" fill="#2b0d17" stroke="#fb7185" strokeWidth="2" strokeDasharray="4 3" />
          <line x1="12" y1="32" x2="52" y2="32" stroke="#881337" strokeWidth="1" />
          <line x1="32" y1="12" x2="32" y2="52" stroke="#881337" strokeWidth="1" />
          <path d="M14 42 Q20 18 36 18 L50 28 Q46 42 30 44 Z" fill="#fb7185" fillOpacity="0.18" stroke="#fda4af" strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M24 32 Q32 24 44 29" fill="none" stroke="#fecdd3" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="22" y1="42" x2="32" y2="20" stroke="#fb7185" strokeWidth="1.4" />
        </svg>
      );
  }
}

/**
 * Unified SVG-first ItemIcon component for all 3D printed products.
 * Shares exact geometry and colors with `src/assets/sprites/icon_*.svg` in Phaser.
 */
export function ItemIcon({ itemId, size = 'full', className = '' }: ItemIconProps) {
  return renderGeometricSvg(itemId, size, className);
}

/** Map each OrderId to its matching Phaser texture key for floating pickup bubbles */
export const ITEM_PHASER_TEXTURE_KEYS: Record<OrderId, string> = {
  cable_clip: 'icon_cable_clip',
  mini_planter: 'icon_mini_planter',
  phone_stand: 'icon_phone_stand',
  car_phone_mount: 'icon_car_mount',
  drone_frame: 'icon_drone_frame',
  custom_bracket: 'icon_custom_bracket',
  custom_gearbox: 'icon_custom_gearbox',
  custom_enclosure: 'icon_custom_enclosure',
  custom_drone_pod: 'icon_custom_drone_pod',
};

/** Map each CustomBlueprintId to its matching Phaser texture key for CAD pickup bubbles */
export const BLUEPRINT_PHASER_TEXTURE_KEYS: Record<CustomBlueprintId, string> = {
  stl_bracket: 'icon_stl_bracket',
  stl_gearbox: 'icon_stl_gearbox',
  stl_enclosure: 'icon_stl_enclosure',
  stl_drone_pod: 'icon_stl_drone_pod',
};
