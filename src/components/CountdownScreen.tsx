import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { FastForward, Volume2, VolumeX, X } from 'lucide-react';
import { TOTAL_REPS, TOTAL_ROUNDS } from '../data/christmasWorkout';
import { useWakeLock } from '../hooks/useWakeLock';
import { playCountdownBeep, playStartGoBeep } from '../lib/audio';
import { triggerHaptic } from '../lib/time';
import { EchoLogo } from './EchoLogo';

interface CountdownScreenProps {
  athleteName: string;
  durationSeconds?: number;
  onComplete: () => void;
  onCancel: () => void;
}

const RING_RADIUS = 122;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function CountdownScreen({
  athleteName,
  durationSeconds = 10,
  onComplete,
  onCancel,
}: CountdownScreenProps) {
  useWakeLock(true);

  // Only re-render once per second instead of every 50ms (vercel-react-best-practices: rerender-derived-state)
  const [displaySeconds, setDisplaySeconds] = useState<number>(durationSeconds);
  const [muted, setMuted] = useState(false);
  const [goPhase, setGoPhase] = useState(false);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const completedRef = useRef(false);
  const lastSecondRef = useRef<number>(durationSeconds);
  const lastBeepSecondRef = useRef<number>(durationSeconds + 1);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const totalMs = durationSeconds * 1000;
    const endAt = Date.now() + totalMs;

    const interval = window.setInterval(() => {
      const left = Math.max(0, endAt - Date.now());
      const sec = Math.ceil(left / 1000);

      if (sec !== lastSecondRef.current && sec >= 1) {
        lastSecondRef.current = sec;
        setDisplaySeconds(sec);
      }

      if (sec <= 3 && sec >= 1 && sec < lastBeepSecondRef.current) {
        lastBeepSecondRef.current = sec;
        triggerHaptic(25);
        if (!mutedRef.current) {
          playCountdownBeep();
        }
      }

      if (left === 0 && !completedRef.current) {
        completedRef.current = true;
        window.clearInterval(interval);
        setGoPhase(true);
        triggerHaptic([60, 40, 90]);
        if (!mutedRef.current) {
          playStartGoBeep();
        }
        window.setTimeout(() => {
          onCompleteRef.current();
        }, 420);
      }
    }, 80);

    return () => window.clearInterval(interval);
  }, [durationSeconds]);

  const isFinalThree = !goPhase && displaySeconds <= 3 && displaySeconds >= 1;

  const ringStyle = {
    '--ring-circumference': `${RING_CIRCUMFERENCE}`,
    '--countdown-duration': `${durationSeconds}s`,
  } as CSSProperties;

  const handleSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    triggerHaptic([40, 40, 60]);
    if (!mutedRef.current) {
      playStartGoBeep();
    }
    onCompleteRef.current();
  };

  return (
    <div className="scoreboard-grid animate-plate-enter pt-safe flex min-h-dvh flex-col justify-between bg-[#09090B] px-4 pb-6 text-[#FAFAFA]">
      {/* Top Bar: Echo Box Identity + Sound Toggle */}
      <header className="mx-auto flex w-full max-w-lg items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <EchoLogo size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">{athleteName}</p>
            <p className="truncate text-xs font-bold text-[#F5C518]">
              12 Days of Christmas • {TOTAL_ROUNDS} rounds ({TOTAL_REPS} reps)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Ativar som da contagem' : 'Silenciar contagem'}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#2A2A32] bg-[#141417] text-[#D4D4D8] transition-[color,border-color,transform] duration-150 hover:border-[#F5C518]/50 hover:text-white active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
        >
          {muted ? (
            <VolumeX className="h-5 w-5 text-[#A1A1AA]" aria-hidden="true" />
          ) : (
            <Volume2 className="h-5 w-5 text-[#F5C518]" aria-hidden="true" />
          )}
        </button>
      </header>

      {/* Center: Massive CrossFit 10s Countdown Ring (60fps CSS ring, 1Hz React tick) */}
      <main className="mx-auto flex w-full max-w-lg flex-col items-center justify-center py-6 text-center">
        <p className="text-xs font-extrabold tracking-[0.22em] text-[#F5C518]">
          {goPhase ? 'VALENDO!' : 'PREPARE-SE PARA A LARGADA'}
        </p>

        <div className="relative mt-6 flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
          <svg
            viewBox="0 0 280 280"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
            style={ringStyle}
          >
            <circle
              cx="140"
              cy="140"
              r={RING_RADIUS}
              fill="rgba(20, 20, 23, 0.85)"
              stroke="#2A2A32"
              strokeWidth="12"
            />
            <circle
              cx="140"
              cy="140"
              r={RING_RADIUS}
              fill="none"
              stroke={goPhase ? '#34D399' : isFinalThree ? '#FFE042' : '#F5C518'}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={goPhase ? 0 : undefined}
              className={`transition-[stroke] duration-150 ${
                goPhase ? '' : 'animate-countdown-ring'
              }`}
            />
          </svg>

          <div
            className="absolute inset-0 flex flex-col items-center justify-center"
            aria-live="assertive"
          >
            <span
              key={goPhase ? 'go' : displaySeconds}
              className={`font-display leading-none font-extrabold tabular-nums ${
                goPhase
                  ? 'animate-go-burst text-8xl text-emerald-400 sm:text-9xl'
                  : isFinalThree
                    ? 'animate-countdown-tick text-[9.5rem] text-[#FFE042] sm:text-[10.5rem]'
                    : 'animate-countdown-tick text-[9.5rem] text-[#F5C518] sm:text-[10.5rem]'
              }`}
            >
              {goPhase ? 'GO!' : displaySeconds}
            </span>
            {!goPhase ? (
              <span className="mt-1 text-xs font-bold text-[#A1A1AA]">
                segundos
              </span>
            ) : null}
          </div>
        </div>

        <p className="mt-6 max-w-xs text-sm font-medium text-[#A1A1AA]">
          {goPhase
            ? 'Cronômetro oficial iniciado!'
            : 'O tempo oficial da Árvore começa automaticamente quando a contagem zerar.'}
        </p>
      </main>

      {/* Bottom Controls: Cancel or Skip Countdown */}
      <footer className="pb-safe mx-auto grid w-full max-w-lg grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex h-14 items-center justify-center gap-2 rounded-2xl border border-[#2A2A32] bg-[#141417] px-4 text-sm font-bold text-[#D4D4D8] transition-[color,border-color,transform] duration-150 hover:border-red-500/50 hover:text-red-400 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          <span>Cancelar</span>
        </button>

        <button
          type="button"
          onClick={handleSkip}
          className="flex h-14 items-center justify-center gap-2 rounded-2xl border border-[#F5C518]/45 bg-[#1A180F] px-4 text-sm font-extrabold text-[#F5C518] transition-[background-color,transform] duration-150 hover:bg-[#272417] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
        >
          <FastForward className="h-4 w-4" aria-hidden="true" />
          <span>Iniciar agora</span>
        </button>
      </footer>
    </div>
  );
}
