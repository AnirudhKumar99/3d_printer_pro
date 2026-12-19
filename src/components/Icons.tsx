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
