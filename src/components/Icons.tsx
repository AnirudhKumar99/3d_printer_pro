interface IconProps {
  className?: string;
}

export function CoinIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <polygon points="53.2,40.8 40.8,53.2 40.8,58.2 53.2,45.8" fill="#b45309" />
      <polygon points="40.8,53.2 23.2,53.2 23.2,58.2 40.8,58.2" fill="#92400e" />
      <polygon points="23.2,53.2 10.8,40.8 10.8,45.8 23.2,58.2" fill="#b45309" />
      <polygon
        points="53.2,40.8 40.8,53.2 23.2,53.2 10.8,40.8 10.8,23.2 23.2,10.8 40.8,10.8 53.2,23.2"
        fill="#fbbf24"
        stroke="#d97706"
        strokeWidth="2"
      />
      <polygon points="10.8,23.2 23.2,10.8 40.8,10.8 53.2,23.2 32,32" fill="#fde047" />
      <polygon
        points="45.9,37.7 37.7,45.9 26.3,45.9 18.1,37.7 18.1,26.3 26.3,18.1 37.7,18.1 45.9,26.3"
        fill="#f59e0b"
        stroke="#d97706"
        strokeWidth="1.6"
      />
      <polygon points="32,23 38,32 32,41 26,32" fill="#fef9c3" />
      <polygon points="32,23 38,32 32,41" fill="#d97706" fillOpacity="0.4" />
    </svg>
  );
}

export function GemIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <polygon points="32,6 52,24 32,30" fill="#22d3ee" />
      <polygon points="32,6 12,24 32,30" fill="#a855f7" />
      <polygon points="32,6 20,14 12,24" fill="#c084fc" />
      <polygon points="32,6 44,14 52,24" fill="#67e8f9" />
      <polygon points="12,24 32,30 22,36" fill="#9333ea" />
      <polygon points="52,24 32,30 42,36" fill="#06b6d4" />
      <polygon points="12,24 22,36 32,58" fill="#581c87" />
      <polygon points="22,36 32,30 32,58" fill="#7e22ce" />
      <polygon points="32,30 42,36 32,58" fill="#0e7490" />
      <polygon points="42,36 52,24 32,58" fill="#164e63" />
      <polygon points="32,9 40,19 32,26 24,19" fill="#e0f2fe" fillOpacity="0.72" />
    </svg>
  );
}

export function SpoolIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <polygon points="10,42 21,51 43,51 54,42 54,46 43,55 21,55 10,46" fill="#1e293b" />
      <polygon points="10,42 21,33 43,33 54,42 43,51 21,51" fill="#475569" />
      <polygon points="14,24 23,31 23,45 14,38" fill="#38bdf8" />
      <polygon points="23,31 41,31 41,45 23,45" fill="#06b6d4" />
      <polygon points="41,31 50,24 50,38 41,45" fill="#0284c7" />
      <polygon points="10,21 21,30 43,30 54,21 54,25 43,34 21,34 10,25" fill="#334155" />
      <polygon points="10,21 21,12 43,12 54,21 43,30 21,30" fill="#64748b" />
      <polygon points="23,21 28,17 36,17 41,21 36,25 28,25" fill="#0f172a" />
    </svg>
  );
}

export function PetgSpoolIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <polygon points="10,42 21,51 43,51 54,42 54,46 43,55 21,55 10,46" fill="#1e293b" />
      <polygon points="10,42 21,33 43,33 54,42 43,51 21,51" fill="#475569" />
      <polygon points="14,24 23,31 23,45 14,38" fill="#c084fc" />
      <polygon points="23,31 41,31 41,45 23,45" fill="#9333ea" />
      <polygon points="41,31 50,24 50,38 41,45" fill="#6b21a8" />
      <line x1="15" y1="29" x2="23" y2="35" stroke="#fde68a" strokeWidth="2.2" />
      <line x1="23" y1="35" x2="41" y2="35" stroke="#fbbf24" strokeWidth="2.2" />
      <polygon points="10,21 21,30 43,30 54,21 54,25 43,34 21,34 10,25" fill="#334155" />
      <polygon points="10,21 21,12 43,12 54,21 43,30 21,30" fill="#64748b" />
      <polygon points="23,21 28,17 36,17 41,21 36,25 28,25" fill="#0f172a" />
      <polygon points="26,21 29,19 35,19 38,21 35,23 29,23" fill="#f59e0b" />
    </svg>
  );
}

export function PlaBagIcon({ className = 'w-7 h-7' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <polygon points="20,12 32,9 44,12 40,20 24,20" fill="#e2e8f0" />
      <polygon points="20,12 32,9 32,20 24,20" fill="#f8fafc" />
      <polygon points="22,18 42,18 40,22 24,22" fill="#0284c7" />
      <polygon points="22,18 32,18 32,22 24,22" fill="#22d3ee" />
      <polygon points="24,22 40,22 49,44 44,54 20,54 15,44" fill="#f1f5f9" />
      <polygon points="32,22 40,22 49,44 44,54 32,54" fill="#cbd5e1" />
      <polygon points="16.5,36 47.5,36 48.5,46 15.5,46" fill="#0284c7" />
      <polygon points="16.5,36 32,36 32,46 15.5,46" fill="#06b6d4" />
      <polygon points="22,38 42,38 42,44 22,44" fill="#0f172a" />
      <polygon points="26,41 28,39 30,41 28,43" fill="#67e8f9" />
      <polygon points="32,41 34,39 36,41 34,43" fill="#38bdf8" />
      <polygon points="38,41 40,39 42,41 40,43" fill="#22d3ee" />
    </svg>
  );
}

export function PetgBagIcon({ className = 'w-7 h-7' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <polygon points="20,12 32,9 44,12 40,20 24,20" fill="#334155" />
      <polygon points="20,12 32,9 32,20 24,20" fill="#475569" />
      <polygon points="22,18 42,18 40,22 24,22" fill="#7e22ce" />
      <polygon points="22,18 32,18 32,22 24,22" fill="#f59e0b" />
      <polygon points="24,22 40,22 49,44 44,54 20,54 15,44" fill="#f3e8ff" />
      <polygon points="32,22 40,22 49,44 44,54 32,54" fill="#d8b4fe" />
      <polygon points="16.5,36 47.5,36 48.5,46 15.5,46" fill="#7e22ce" />
      <polygon points="16.5,36 32,36 32,46 15.5,46" fill="#a855f7" />
      <polygon points="16,44 48,44 48.5,46.5 15.5,46.5" fill="#f59e0b" />
      <polygon points="21,38 43,38 43,43.5 21,43.5" fill="#0f172a" />
      <polygon points="25,40.7 27,38.7 29,40.7 27,42.7" fill="#fde047" />
      <polygon points="31,40.7 33,38.7 35,40.7 33,42.7" fill="#fbbf24" />
      <polygon points="37,40.7 39,38.7 41,40.7 39,42.7" fill="#f59e0b" />
    </svg>
  );
}

export function RecyclerIcon({ className = 'w-7 h-7' }: IconProps) {
  return (
    <svg viewBox="0 0 128 112" className={className} aria-hidden="true">
      <polygon points="26,70 64,89 64,98 26,79" fill="#334155" />
      <polygon points="64,89 102,70 102,79 64,98" fill="#1e293b" />
      <polygon points="31,46 64,62 64,85 31,69" fill="#0d9488" />
      <polygon points="64,62 97,46 97,69 64,85" fill="#0f766e" />
      <polygon points="24,30 64,50 64,62 31,46" fill="#2dd4bf" />
      <polygon points="64,50 104,30 97,46 64,62" fill="#0f766e" />
      <polygon points="64,10 104,30 64,50 24,30" fill="#5eead4" />
      <polygon points="64,16 92,30 64,44 36,30" fill="#0f172a" />
    </svg>
  );
}

export function PrinterIcon({ className = 'w-7 h-7' }: IconProps) {
  return (
    <svg viewBox="0 0 128 124" className={className} aria-hidden="true">
      <polygon points="26,76 64,95 64,109 26,90" fill="#334155" />
      <polygon points="64,95 102,76 102,90 64,109" fill="#1e293b" />
      <polygon points="64,57 102,76 64,95 26,76" fill="#475569" />
      <polygon points="26,86 64,105 64,109 26,90" fill="#f97316" />
      <polygon points="64,105 102,86 102,90 64,109" fill="#c2410c" />
      <polygon points="29,25 35,28 35,76 29,73" fill="#475569" />
      <polygon points="93,28 99,25 99,73 93,76" fill="#1e293b" />
      <polygon points="34,44 94,44 94,49 34,49" fill="#cbd5e1" />
      <polygon points="55,37 64,41 64,54 55,50" fill="#f97316" />
      <polygon points="64,41 73,37 73,50 64,54" fill="#c2410c" />
      <polygon points="64,32 73,37 64,41 55,37" fill="#fb923c" />
      <polygon points="61,52 67,52 64,60" fill="#fbbf24" />
      <polygon points="29,25 64,8 67,10 35,28" fill="#fb923c" />
      <polygon points="64,8 99,25 93,28 61,10" fill="#f97316" />
    </svg>
  );
}

export function TrophyCubeIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <polygon points="16,46 32,54 32,58 16,50" fill="#334155" />
      <polygon points="32,54 48,46 48,50 32,58" fill="#1e293b" />
      <polygon points="20,42 32,48 32,51 20,45" fill="#f97316" />
      <polygon points="32,48 44,42 44,45 32,51" fill="#ea580c" />
      <polygon points="32,9 49,18 32,27 15,18" fill="#7dd3fc" />
      <polygon points="15,18 32,27 32,44 15,35" fill="#0ea5e9" />
      <polygon points="32,27 49,18 49,35 32,44" fill="#0369a1" />
      <polygon points="32,13 38,18 32,23 26,18" fill="#fde047" />
    </svg>
  );
}

export function BoltIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13 2 4 14h6l-1 8 11-13h-6l-1-7Z" />
    </svg>
  );
}

export function StarIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <polygon points="12,2.5 14.9,8.6 21.6,9.5 16.7,14.2 17.9,20.9 12,17.7 6.1,20.9 7.3,14.2 2.4,9.5 9.1,8.6" />
    </svg>
  );
}

export function CloseXIcon({ className = 'w-3 h-3' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  );
}

export function SoundOnIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fillOpacity="0.2" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

export function SoundOffIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" fillOpacity="0.2" />
      <line x1="22" y1="9" x2="16" y2="15" />
      <line x1="16" y1="9" x2="22" y2="15" />
    </svg>
  );
}

export function HelpIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M9.4 9.3a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.3-2.6 4" />
      <circle cx="12" cy="17.3" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CadWorkstationIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <polygon points="10,44 32,55 54,44 32,33" fill="#475569" />
      <polygon points="10,44 32,55 32,59 10,48" fill="#334155" />
      <polygon points="32,55 54,44 54,48 32,59" fill="#1e293b" />
      <polygon points="10,46 32,57 32,59 10,48" fill="#06b6d4" />
      <polygon points="14,18 30,26 30,39 14,31" fill="#083344" stroke="#22d3ee" strokeWidth="1.8" />
      <polygon points="32,26 46,19 46,32 32,39" fill="#083344" stroke="#38bdf8" strokeWidth="1.8" />
      <polygon points="44,29 52,33 52,44 44,40" fill="#1e293b" />
      <circle cx="48" cy="37" r="1.4" fill="#22d3ee" />
    </svg>
  );
}

export function StlBadgeIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="4" fill="#083344" stroke="#22d3ee" strokeWidth="1.8" />
      <polygon points="12,7 17,10 12,13 7,10" fill="none" stroke="#67e8f9" strokeWidth="1.3" />
      <polyline points="7,10 7,15 12,18 17,15 17,10" fill="none" stroke="#22d3ee" strokeWidth="1.3" />
      <line x1="12" y1="13" x2="12" y2="18" stroke="#22d3ee" strokeWidth="1.3" />
    </svg>
  );
}

export function JournalIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
      <line x1="9" y1="7" x2="16" y2="7" />
      <line x1="9" y1="11" x2="14" y2="11" />
    </svg>
  );
}
