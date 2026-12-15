import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  Maximize2,
  Minimize2,
  QrCode,
  RefreshCw,
  X,
} from 'lucide-react';
import { TOTAL_ROUNDS } from '../data/christmasWorkout';
import { useRealtimeRanking } from '../hooks/useRealtimeRanking';
import { useWakeLock } from '../hooks/useWakeLock';
import { formatDuration } from '../lib/time';
import type { ChristmasSessionRecord } from '../types/christmas';
import { EchoLogo } from './EchoLogo';

function getAthleteAccessUrl(): string {
  if (typeof window === 'undefined') return '';
  const { origin, pathname } = window.location;
  const cleanedPath = pathname.replace(/\/ranking\/?$/i, '/');
  return `${origin}${cleanedPath.endsWith('/') ? cleanedPath : `${cleanedPath}/`}`;
}

function formatShortUrl(url: string): string {
  return url.replace(/^https?:\/\//i, '').replace(/\/$/, '');
}

export function RankingBoard() {
  useWakeLock(true);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const athleteUrl = useMemo(() => getAthleteAccessUrl(), []);
  const shortUrl = useMemo(() => formatShortUrl(athleteUrl), [athleteUrl]);

  const {
    sessions,
    counts,
    loading,
    error,
    connectionStatus,
    nowMs,
    refresh,
  } = useRealtimeRanking();

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && qrModalOpen) {
        setQrModalOpen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [qrModalOpen]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if blocked by browser policy
    }
  }, []);

  const podiumSessions = useMemo(() => sessions.slice(0, 3), [sessions]);
  const otherSessions = useMemo(() => sessions.slice(3), [sessions]);

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-hidden bg-[#061310] text-[#FAFAFA]">
      {/* Festive Echo Box Christmas 16:9 Artwork Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: 'url("./ranking-bg.jpg")' }}
      />
      {/* Balanced emerald-night vignette keeping center ultra-clean while corner art shines */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_center,rgba(5,16,13,0.78)_0%,rgba(5,16,13,0.48)_66%,rgba(4,12,10,0.58)_100%)]"
      />

      <a
        href="#ranking-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-[#F5C518] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#09090B]"
      >
        Pular para o ranking
      </a>

      {/* Clean Borderless TV Broadcast Header */}
      <header className="sticky top-0 z-30 bg-gradient-to-b from-[#040E0C]/92 via-[#061310]/80 to-[#061310]/45 backdrop-blur-md">
        <div className="mx-auto w-full max-w-[1680px] px-5 pt-3.5 pb-3 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Left: Echo Box Brand + Live Status */}
            <div className="flex items-center gap-3.5">
              <EchoLogo size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    translate="no"
                    className="text-xs font-extrabold tracking-[0.18em] text-[#F5C518]"
                  >
                    ECHO BOX • 12 DAYS OF CHRISTMAS
                  </span>
                  <LiveStatusDot status={connectionStatus} />
                </div>
                <h1 className="font-display mt-0.5 text-3xl leading-none font-extrabold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] sm:text-4xl lg:text-5xl">
                  RANKING AO VIVO
                </h1>
              </div>
            </div>

            {/* Right: Clean Inline Counters + QR Trigger + TV Controls */}
            <div className="flex flex-wrap items-center gap-5">
              <div className="hidden items-center gap-5 lg:flex">
                <InlineStat value={counts.active} label="Em treino" accent="gold" />
                <span className="h-7 w-px bg-[#F5C518]/25" aria-hidden="true" />
                <InlineStat value={counts.completed} label="Finalizados" accent="emerald" />
                <span className="h-7 w-px bg-[#F5C518]/25" aria-hidden="true" />
                <InlineStat value={counts.total} label="Atletas" accent="neutral" />
              </div>

              <span className="hidden h-7 w-px bg-white/15 lg:block" aria-hidden="true" />

              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className="group flex items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
                title="Ampliar QR Code na TV"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white p-1 shadow-[0_6px_18px_rgba(0,0,0,0.45)] transition-transform group-hover:scale-105">
                  <QRCodeSVG
                    value={athleteUrl || 'https://echobox.example'}
                    size={36}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#09090B"
                  />
                </span>
                <span className="leading-tight">
                  <span className="block text-xs font-extrabold text-[#F5C518]">
                    QR Code Atletas
                  </span>
                  <span className="block text-[11px] font-medium text-[#D4D4D8]">
                    Ampliar na TV
                  </span>
                </span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void refresh()}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#D4D4D8] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
                  aria-label="Atualizar ranking"
                  title="Atualizar agora"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#F5C518] px-4 text-xs font-extrabold text-[#09090B] shadow-[0_6px_20px_rgba(245,197,24,0.25)] transition-colors hover:bg-[#FFE042] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE042] focus-visible:ring-offset-2 focus-visible:ring-offset-[#061310]"
                  title={isFullscreen ? 'Sair da tela cheia' : 'Exibir em tela cheia na TV'}
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sair TV</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tela Cheia TV</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Counters */}
          <div className="mt-2.5 flex items-center justify-between text-xs font-bold tabular-nums lg:hidden">
            <span className="text-[#D4D4D8]">Árvore de Natal • 12 Rounds (364 reps)</span>
            <div className="flex items-center gap-3">
              <span className="text-[#F5C518]">{counts.active} em treino</span>
              <span className="text-emerald-400">{counts.completed} finalizados</span>
            </div>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="h-px w-full bg-gradient-to-r from-transparent via-[#F5C518]/45 to-transparent"
        />
      </header>

      {/* Main TV Scoreboard Content */}
      <main
        id="ranking-main"
        className="relative z-10 mx-auto flex w-full max-w-[1620px] flex-1 flex-col justify-center px-5 py-5 sm:px-8 lg:px-10"
      >
        {error ? (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 text-center text-sm font-semibold text-amber-200"
          >
            Conexão instável com o servidor ({error}). Exibindo último estado sincronizado.
          </div>
        ) : null}

        {loading ? (
          <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-6 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-44 animate-pulse rounded-2xl bg-white/[0.04]"
              />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          /* Clean Floating Pre-Heat TV Landing over the Christmas Artwork */
          <section className="animate-plate-enter mx-auto grid max-w-4xl grid-cols-1 items-center gap-10 py-6 md:grid-cols-[auto_1fr]">
            <div className="mx-auto rounded-2xl bg-white p-4 shadow-[0_20px_60px_rgba(0,0,0,0.65)]">
              <QRCodeSVG
                value={athleteUrl || 'https://echobox.example'}
                size={236}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#09090B"
              />
            </div>

            <div className="text-center md:text-left">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold tracking-[0.16em] text-[#F5C518] uppercase">
                <QrCode className="h-4 w-4" aria-hidden="true" />
                Aguardando largada
              </span>
              <h2 className="font-display mt-2.5 text-4xl leading-none font-extrabold text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] sm:text-5xl lg:text-6xl">
                Escaneie para iniciar a Árvore de Natal
              </h2>
              <p className="mt-3 max-w-xl text-base text-[#E4E4E7] drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
                Aponte a câmera do celular para o QR Code, digite seu nome e dê o play nos 12 Days of Christmas. Seu progresso aparece aqui na TV em tempo real.
              </p>
              <p className="mt-4 font-mono text-sm font-bold text-[#F5C518] break-all">
                {shortUrl}
              </p>
            </div>
          </section>
        ) : (
          <div className="w-full space-y-5">
            {/* TOP 3 PODIUM SPOTLIGHT — Borderless with metallic Gold / Silver / Bronze medals below rank */}
            <section aria-label="Pódio Top 3">
              <div
                className={`mx-auto grid items-end gap-6 lg:gap-8 ${
                  podiumSessions.length === 1
                    ? 'max-w-xl grid-cols-1'
                    : podiumSessions.length === 2
                      ? 'max-w-4xl grid-cols-1 md:grid-cols-2'
                      : 'grid-cols-1 md:grid-cols-3'
                }`}
              >
                {podiumSessions.map((item, idx) => (
                  <PodiumSpot
                    key={item.id}
                    session={item}
                    rank={(idx + 1) as 1 | 2 | 3}
                    nowMs={item.status === 'completed' ? 0 : nowMs}
                    olympicOrder={podiumSessions.length === 3}
                  />
                ))}
              </div>
            </section>

            {/* REMAINING ATHLETES (4º+) — Compact 2-Column Layout to Avoid Scroll on TV */}
            {otherSessions.length > 0 ? (
              <section aria-label="Demais atletas" className="pt-1">
                <div className="mb-3 flex items-center gap-4">
                  <div
                    aria-hidden="true"
                    className="h-px flex-1 bg-gradient-to-r from-transparent via-[#F5C518]/30 to-[#F5C518]/30"
                  />
                  <span className="text-[11px] font-extrabold tracking-[0.2em] text-[#F5C518]/85 uppercase">
                    Classificação Geral
                  </span>
                  <div
                    aria-hidden="true"
                    className="h-px flex-1 bg-gradient-to-l from-transparent via-[#F5C518]/30 to-[#F5C518]/30"
                  />
                </div>

                <div className="grid grid-cols-1 gap-x-10 gap-y-1 lg:grid-cols-2">
                  {otherSessions.map((item, idx) => (
                    <CompactRankingRow
                      key={item.id}
                      session={item}
                      rank={idx + 4}
                      nowMs={item.status === 'completed' ? 0 : nowMs}
                    />
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        )}
      </main>

      {/* Clean Floating Signature Footer */}
      <footer className="relative z-10 flex items-center justify-center gap-4 px-6 pt-1 pb-4 text-center">
        <span
          aria-hidden="true"
          className="h-px w-14 bg-gradient-to-r from-transparent to-[#F5C518]/60"
        />
        <p
          translate="no"
          className="font-display text-lg font-extrabold tracking-[0.18em] text-[#F5C518] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
        >
          TOGETHER UNTIL THE LAST REP.
        </p>
        <span
          aria-hidden="true"
          className="h-px w-14 bg-gradient-to-l from-transparent to-[#F5C518]/60"
        />
      </footer>

      {/* Fullscreen QR Code Overlay Modal for Coach */}
      {qrModalOpen ? (
        <div
          className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-[#040D0B]/92 p-6 backdrop-blur-lg"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
          onClick={() => setQrModalOpen(false)}
        >
          <div
            className="animate-modal-panel relative w-full max-w-lg p-6 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setQrModalOpen(false)}
              aria-label="Fechar QR Code"
              className="absolute top-0 right-0 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-[#E4E4E7] transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="flex items-center justify-center gap-3">
              <EchoLogo size="md" />
              <div className="text-left">
                <p
                  translate="no"
                  className="text-xs font-extrabold tracking-[0.18em] text-[#F5C518]"
                >
                  ECHO BOX
                </p>
                <h2
                  id="qr-modal-title"
                  className="font-display text-3xl leading-none font-extrabold text-white"
                >
                  12 DAYS OF CHRISTMAS
                </h2>
              </div>
            </div>

            <div className="mx-auto mt-6 inline-block rounded-2xl bg-white p-5 shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
              <QRCodeSVG
                value={athleteUrl || 'https://echobox.example'}
                size={280}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#09090B"
              />
            </div>

            <p className="font-display mt-5 text-2xl font-extrabold text-white">
              Aponte a câmera e comece seu treino
            </p>
            <p className="mt-2 font-mono text-sm font-semibold text-[#F5C518] break-all">
              {shortUrl}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

const MEDAL_PALETTES = {
  1: {
    ribbonL: '#DC2626',
    ribbonR: '#991B1B',
    coinTop: '#FFF099',
    coinMid: '#F5C518',
    coinBot: '#B47B06',
    rim: '#FFE57F',
    star: '#7C4D00',
  },
  2: {
    ribbonL: '#475569',
    ribbonR: '#334155',
    coinTop: '#FFFFFF',
    coinMid: '#D4D4D8',
    coinBot: '#71717A',
    rim: '#F4F4F5',
    star: '#3F3F46',
  },
  3: {
    ribbonL: '#047857',
    ribbonR: '#065F46',
    coinTop: '#FDBA74',
    coinMid: '#D97706',
    coinBot: '#78350F',
    rim: '#FED7AA',
    star: '#582508',
  },
} as const;

const MedalEmblem = memo(function MedalEmblem({ rank }: { rank: 1 | 2 | 3 }) {
  const palette = MEDAL_PALETTES[rank];
  const gradId = `medal-grad-${rank}`;

  return (
    <svg
      viewBox="0 0 40 48"
      className="h-10 w-8 drop-shadow-[0_4px_10px_rgba(0,0,0,0.75)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.coinTop} />
          <stop offset="52%" stopColor={palette.coinMid} />
          <stop offset="100%" stopColor={palette.coinBot} />
        </linearGradient>
      </defs>
      {/* Top V-Ribbon */}
      <polygon points="8,2 17,2 21,18 14,18" fill={palette.ribbonL} />
      <polygon points="32,2 23,2 19,18 26,18" fill={palette.ribbonR} />
      {/* Medal Coin */}
      <circle
        cx="20"
        cy="30"
        r="14.5"
        fill={`url(#${gradId})`}
        stroke={palette.rim}
        strokeWidth="1.8"
      />
      <circle
        cx="20"
        cy="30"
        r="10.5"
        fill="none"
        stroke={palette.star}
        strokeOpacity="0.35"
        strokeWidth="1"
      />
      {/* Center Star */}
      <polygon
        points="20,22.8 22.1,27.3 27,27.9 23.4,31.3 24.3,36.1 20,33.7 15.7,36.1 16.6,31.3 13,27.9 17.9,27.3"
        fill={palette.star}
      />
    </svg>
  );
});

const PodiumSpot = memo(function PodiumSpot({
  session,
  rank,
  nowMs,
  olympicOrder = false,
}: {
  session: ChristmasSessionRecord;
  rank: 1 | 2 | 3;
  nowMs: number;
  olympicOrder?: boolean;
}) {
  const isCompleted = session.status === 'completed';
  const isFullDone = isCompleted && session.completed_reps >= session.total_reps;
  const isPartialFinished = isCompleted && !isFullDone;
  const liveElapsedMs = isCompleted
    ? session.elapsed_ms
    : Math.max(session.elapsed_ms, nowMs - Date.parse(session.started_at));
  const remainingReps = Math.max(0, session.total_reps - session.completed_reps);

  const rankColor =
    rank === 1
      ? 'text-[#F5C518]'
      : rank === 2
        ? 'text-[#F4F4F5]'
        : 'text-[#F59E0B]';

  const topLineGrad =
    rank === 1
      ? 'from-[#F5C518] via-[#FFE042] to-transparent'
      : rank === 2
        ? 'from-[#E4E4E7] via-[#A1A1AA]/70 to-transparent'
        : 'from-[#EA8C38] via-[#B45309]/70 to-transparent';

  const ambientGlow =
    rank === 1
      ? 'bg-[radial-gradient(ellipse_at_top_left,rgba(245,197,24,0.14)_0%,transparent_70%)]'
      : rank === 2
        ? 'bg-[radial-gradient(ellipse_at_top_left,rgba(228,228,231,0.08)_0%,transparent_70%)]'
        : 'bg-[radial-gradient(ellipse_at_top_left,rgba(234,140,56,0.10)_0%,transparent_70%)]';

  const podiumPositionClass = olympicOrder
    ? rank === 1
      ? 'md:order-2 md:-translate-y-2.5'
      : rank === 2
        ? 'md:order-1 md:translate-y-1.5'
        : 'md:order-3 md:translate-y-2.5'
    : '';

  return (
    <article
      style={{ animationDelay: `${(rank - 1) * 60}ms` }}
      className={`animate-plate-enter relative px-4 pt-4 pb-3 ${ambientGlow} ${podiumPositionClass}`}
    >
      {/* Delicate metallic top accent hairline (sharp straight edges) */}
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${topLineGrad}`}
      />

      <div className="flex items-start gap-4">
        {/* Rank Number + Metallic Medal directly below */}
        <div className="flex shrink-0 flex-col items-center">
          <span
            className={`font-display text-5xl leading-none font-extrabold tabular-nums drop-shadow-[0_3px_12px_rgba(0,0,0,0.85)] ${rankColor}`}
          >
            {rank}º
          </span>
          <div className="mt-1">
            <MedalEmblem rank={rank} />
          </div>
        </div>

        {/* Athlete Name, Status & Massive Time */}
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-3xl leading-none font-extrabold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] xl:text-4xl">
            {session.athlete_name}
          </h2>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
            <span className="text-[#D4D4D8] tabular-nums">
              Round {session.current_round}/{TOTAL_ROUNDS}
            </span>
            <span className="text-white/30" aria-hidden="true">•</span>
            {isFullDone ? (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Finalizado
              </span>
            ) : isPartialFinished ? (
              <span className="text-amber-300">
                Encerrado ({session.progress_percent}%)
              </span>
            ) : (
              <span translate="no" className="truncate text-[#F5C518]">
                {session.current_stage_label}
              </span>
            )}
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2 tabular-nums">
            <p
              className={`font-display text-5xl leading-none font-extrabold drop-shadow-[0_3px_14px_rgba(0,0,0,0.9)] xl:text-[3.5rem] ${
                isFullDone
                  ? 'text-emerald-400'
                  : isPartialFinished
                    ? 'text-amber-300'
                    : 'text-[#F5C518]'
              }`}
            >
              {formatDuration(liveElapsedMs, isCompleted)}
            </p>
            <span className="text-sm font-extrabold text-[#E4E4E7]">
              {session.progress_percent}%
            </span>
          </div>
        </div>
      </div>

      {/* Sleek Progress Bar & Reps Readout (GPU-composited scaleX) */}
      <div className="mt-3">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/12">
          <div
            className={`h-full w-full origin-left rounded-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isFullDone
                ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.45)]'
                : isPartialFinished
                  ? 'bg-amber-400'
                  : 'bg-[#F5C518] shadow-[0_0_12px_rgba(245,197,24,0.4)]'
            }`}
            style={{ transform: `scaleX(${Math.max(0.02, session.progress_percent / 100)})` }}
          />
        </div>

        <div className="mt-1.5 flex items-center justify-between text-xs font-bold text-[#D4D4D8] tabular-nums drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
          <span>
            {session.completed_reps}/{session.total_reps} reps
            {!isCompleted && remainingReps > 0 ? ` • faltam ${remainingReps}` : ''}
          </span>
          <span>
            Rounds: {session.completed_rounds}/{TOTAL_ROUNDS}
          </span>
        </div>
      </div>
    </article>
  );
});

const CompactRankingRow = memo(function CompactRankingRow({
  session,
  rank,
  nowMs,
}: {
  session: ChristmasSessionRecord;
  rank: number;
  nowMs: number;
}) {
  const isCompleted = session.status === 'completed';
  const isFullDone = isCompleted && session.completed_reps >= session.total_reps;
  const isPartialFinished = isCompleted && !isFullDone;
  const liveElapsedMs = isCompleted
    ? session.elapsed_ms
    : Math.max(session.elapsed_ms, nowMs - Date.parse(session.started_at));
  const remainingReps = Math.max(0, session.total_reps - session.completed_reps);

  return (
    <article className="relative border-b border-[#F5C518]/15 py-2.5 pl-4">
      <span
        aria-hidden="true"
        className={`absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-full ${
          isFullDone
            ? 'bg-emerald-400/90'
            : isPartialFinished
              ? 'bg-amber-400/80'
              : 'bg-[#F5C518]/55'
        }`}
      />

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-3">
          <span className="w-9 shrink-0 font-display text-2xl leading-none font-extrabold text-[#D4D4D8] tabular-nums">
            {rank}º
          </span>

          <div className="min-w-0">
            <h3 className="truncate font-display text-2xl leading-none font-extrabold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              {session.athlete_name}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] font-bold">
              <span className="text-[#D4D4D8] tabular-nums">
                R{session.current_round}/{TOTAL_ROUNDS}
              </span>
              <span className="text-white/30" aria-hidden="true">•</span>
              {isFullDone ? (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Finalizado
                </span>
              ) : isPartialFinished ? (
                <span className="text-amber-300">
                  Encerrado ({session.progress_percent}%)
                </span>
              ) : (
                <span translate="no" className="truncate text-[#F5C518]">
                  {session.current_stage_label}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 text-right tabular-nums">
          <p
            className={`font-display text-3xl leading-none font-extrabold drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] ${
              isFullDone
                ? 'text-emerald-400'
                : isPartialFinished
                  ? 'text-amber-300'
                  : 'text-[#F5C518]'
            }`}
          >
            {formatDuration(liveElapsedMs, isCompleted)}
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-[#D4D4D8]">
            {session.completed_reps}/{session.total_reps} reps
            {!isCompleted && remainingReps > 0 ? ` (-${remainingReps})` : ''} • {session.progress_percent}%
          </p>
        </div>
      </div>

      {/* Slender Progress Bar (GPU-composited scaleX) */}
      <div className="mt-2 pl-12">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
          <div
            className={`h-full w-full origin-left rounded-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isFullDone
                ? 'bg-emerald-400'
                : isPartialFinished
                  ? 'bg-amber-400'
                  : 'bg-[#F5C518]'
            }`}
            style={{ transform: `scaleX(${Math.max(0.02, session.progress_percent / 100)})` }}
          />
        </div>
      </div>
    </article>
  );
});

function LiveStatusDot({ status }: { status: 'connecting' | 'live' | 'reconnecting' }) {
  if (status === 'live') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-emerald-400">
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
        </span>
        AO VIVO
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-amber-300">
      <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
      {status === 'connecting' ? 'CONECTANDO…' : 'RECONECTANDO…'}
    </span>
  );
}

function InlineStat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: 'gold' | 'emerald' | 'neutral';
}) {
  const valueClass =
    accent === 'gold'
      ? 'text-[#F5C518]'
      : accent === 'emerald'
        ? 'text-emerald-400'
        : 'text-white';
  return (
    <div className="text-right leading-none">
      <p className={`font-display text-3xl leading-none font-extrabold tabular-nums ${valueClass}`}>
        {value}
      </p>
      <p className="mt-1 text-[10px] font-bold tracking-wide text-[#D4D4D8] uppercase">
        {label}
      </p>
    </div>
  );
}

export default RankingBoard;
