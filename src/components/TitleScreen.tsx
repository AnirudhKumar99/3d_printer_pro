import { GAME_TAGLINE, GAME_TITLE } from '../config/gameConfig';
import { useGameStore } from '../store/gameStore';

export function TitleScreen() {
  const appPhase = useGameStore((s) => s.appPhase);
  const enterFromTitle = useGameStore((s) => s.enterFromTitle);

  if (appPhase !== 'title') return null;

  return (
    <div
      className="absolute inset-0 z-40 flex flex-col items-center justify-center px-6 select-none touch-none overscroll-none animate-fade-in"
      style={{
        background:
          'radial-gradient(circle at 50% 48%, rgba(15, 23, 42, 0.36) 0%, rgba(2, 6, 23, 0.84) 100%)',
      }}
      aria-label={`${GAME_TITLE} Title Screen`}
    >
      <div className="flex flex-col items-center gap-4 text-center max-w-md">
        {/* Crisp SVG Brand Emblem & Fine Print Editorial Wordmark */}
        <div className="flex flex-col items-center gap-2 drop-shadow-[0_10px_28px_rgba(2,6,23,0.92)]">
          <svg viewBox="0 0 320 112" className="w-[min(300px,78vw)] h-auto" role="img" aria-label={GAME_TITLE}>
            {/* Spool + Nozzle Emblem */}
            <g transform="translate(136, 4)">
              <circle cx="24" cy="20" r="16" fill="#0f172a" stroke="#22d3ee" strokeWidth="2.5" />
              <circle cx="24" cy="20" r="9" fill="#083344" stroke="#38bdf8" strokeWidth="1.8" />
              <circle cx="24" cy="20" r="3.5" fill="#fbbf24" />
              <polygon points="19,2 29,2 24,10" fill="#f97316" />
            </g>

            {/* Editorial Wordmark */}
            <text
              x="160"
              y="76"
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="42"
              fontWeight="900"
              letterSpacing="2"
              fontFamily="Inter, system-ui, sans-serif"
            >
              FINE <tspan fill="#22d3ee">PRINT</tspan>
            </text>

            {/* Calibration Ruler Underline */}
            <line x1="42" y1="88" x2="278" y2="88" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />
            {[56, 86, 116, 146, 160, 174, 204, 234, 264].map((x, idx) => (
              <line
                key={x}
                x1={x}
                y1={88}
                x2={x}
                y2={idx === 4 ? 97 : 93}
                stroke={idx === 4 ? '#fbbf24' : '#7dd3fc'}
                strokeWidth={idx === 4 ? '2' : '1.3'}
                strokeLinecap="round"
              />
            ))}
          </svg>

          <p className="text-xs sm:text-sm font-bold tracking-[0.2em] uppercase text-slate-200/95">
            {GAME_TAGLINE}
          </p>
        </div>

        {/* Single Clean Play CTA */}
        <button
          type="button"
          onClick={() => enterFromTitle()}
          className="mt-2 px-10 py-3.5 rounded-2xl bg-gradient-to-b from-cyan-400 to-sky-500 hover:from-cyan-300 hover:to-sky-400 text-slate-950 font-black text-base sm:text-lg tracking-wide shadow-[0_12px_32px_rgba(34,211,238,0.4)] border border-cyan-200/80 active:scale-95 transition cursor-pointer min-w-[168px]"
        >
          Play
        </button>
      </div>
    </div>
  );
}
