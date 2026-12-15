import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
} from 'lucide-react';
import { TOTAL_ROUNDS, type WorkoutMetrics } from '../data/christmasWorkout';
import {
  downloadStoryBlob,
  generateChristmasStoryBlob,
  STORY_BACKGROUNDS,
  type StoryBackgroundId,
} from '../lib/storyCard';
import { formatClockTime, formatDuration } from '../lib/time';
import type { LocalWorkoutSession } from '../types/christmas';
import { EchoLogo } from './EchoLogo';

interface WorkoutCompleteProps {
  session: LocalWorkoutSession;
  metrics: WorkoutMetrics;
  onStartNew: () => void;
}

function InstagramIcon({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <linearGradient
          id="ig-story-grad"
          x1="2"
          y1="22"
          x2="22"
          y2="2"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FD5949" />
          <stop offset="35%" stopColor="#D6249F" />
          <stop offset="70%" stopColor="#833AB4" />
          <stop offset="100%" stopColor="#FCAF45" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="20" height="20" rx="5.5" fill="url(#ig-story-grad)" />
      <rect
        x="6.5"
        y="6.5"
        width="11"
        height="11"
        rx="3.2"
        stroke="#FFFFFF"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="12" r="2.6" stroke="#FFFFFF" strokeWidth="1.8" />
      <circle cx="15.8" cy="8.2" r="0.95" fill="#FFFFFF" />
    </svg>
  );
}

export function WorkoutComplete({
  session,
  metrics,
  onStartNew,
}: WorkoutCompleteProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [previewUrls, setPreviewUrls] = useState<Partial<Record<StoryBackgroundId, string>>>({});
  const [busyAction, setBusyAction] = useState<'story' | 'download' | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedBg = STORY_BACKGROUNDS[selectedIndex]?.id ?? STORY_BACKGROUNDS[0].id;
  const activeBgOption = STORY_BACKGROUNDS[selectedIndex] ?? STORY_BACKGROUNDS[0];

  const carouselRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const rafScrollRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
  });

  const blobCacheRef = useRef<Map<StoryBackgroundId, Blob>>(new Map());
  const urlCacheRef = useRef<Map<StoryBackgroundId, string>>(new Map());
  const inFlightRef = useRef<Set<StoryBackgroundId>>(new Set());

  useEffect(() => {
    blobCacheRef.current.clear();
    inFlightRef.current.clear();
    for (const url of urlCacheRef.current.values()) {
      URL.revokeObjectURL(url);
    }
    urlCacheRef.current.clear();
    setPreviewUrls({});
  }, [session.id, session.elapsedMs, metrics.completedReps, metrics.completedRounds]);

  useEffect(() => {
    const urls = urlCacheRef.current;
    return () => {
      for (const url of urls.values()) {
        URL.revokeObjectURL(url);
      }
      urls.clear();
    };
  }, []);

  const ensureRendered = useCallback(
    (bgId: StoryBackgroundId) => {
      if (urlCacheRef.current.has(bgId) || inFlightRef.current.has(bgId)) return;
      inFlightRef.current.add(bgId);
      void generateChristmasStoryBlob(session, metrics, bgId)
        .then((blob) => {
          blobCacheRef.current.set(bgId, blob);
          const objectUrl = URL.createObjectURL(blob);
          urlCacheRef.current.set(bgId, objectUrl);
          setPreviewUrls((prev) => ({ ...prev, [bgId]: objectUrl }));
        })
        .catch(() => {
          // Thumbnail fallback stays visible
        })
        .finally(() => {
          inFlightRef.current.delete(bgId);
        });
    },
    [session, metrics],
  );

  useEffect(() => {
    const current = STORY_BACKGROUNDS[selectedIndex];
    if (current) ensureRendered(current.id);

    const neighbors = [
      STORY_BACKGROUNDS[selectedIndex - 1],
      STORY_BACKGROUNDS[selectedIndex + 1],
    ];
    const timer = window.setTimeout(() => {
      for (const n of neighbors) {
        if (n) ensureRendered(n.id);
      }
    }, 80);

    return () => window.clearTimeout(timer);
  }, [selectedIndex, ensureRendered]);

  const scrollToSlide = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(STORY_BACKGROUNDS.length - 1, index));
    setSelectedIndex(clamped);
    setFeedback(null);
    const container = carouselRef.current;
    const slide = slideRefs.current[clamped];
    if (container && slide) {
      const targetLeft =
        slide.offsetLeft + slide.offsetWidth / 2 - container.clientWidth / 2;
      container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const container = carouselRef.current;
    const slide = slideRefs.current[0];
    if (container && slide) {
      const targetLeft =
        slide.offsetLeft + slide.offsetWidth / 2 - container.clientWidth / 2;
      container.scrollLeft = Math.max(0, targetLeft);
    }
  }, []);

  const handleCarouselScroll = useCallback(() => {
    if (rafScrollRef.current !== null) return;
    rafScrollRef.current = window.requestAnimationFrame(() => {
      rafScrollRef.current = null;
      const container = carouselRef.current;
      if (!container) return;
      const center = container.scrollLeft + container.clientWidth / 2;
      let closestIdx = 0;
      let minDist = Number.POSITIVE_INFINITY;
      slideRefs.current.forEach((slide, idx) => {
        if (!slide) return;
        const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
        const dist = Math.abs(slideCenter - center);
        if (dist < minDist) {
          minDist = dist;
          closestIdx = idx;
        }
      });
      setSelectedIndex((prev) => (prev === closestIdx ? prev : closestIdx));
    });
  }, []);

  useEffect(() => {
    return () => {
      if (rafScrollRef.current !== null) {
        window.cancelAnimationFrame(rafScrollRef.current);
      }
    };
  }, []);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const container = carouselRef.current;
    if (!container) return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startScrollLeft: container.scrollLeft,
      moved: false,
    };
    container.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const container = carouselRef.current;
    if (!container) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 6) {
      drag.moved = true;
    }
    container.scrollLeft = drag.startScrollLeft - dx;
  };

  const handlePointerEnd = () => {
    const drag = dragStateRef.current;
    if (!drag.active) return;
    const container = carouselRef.current;
    if (container && drag.pointerId !== null && container.hasPointerCapture(drag.pointerId)) {
      container.releasePointerCapture(drag.pointerId);
    }
    drag.active = false;
    drag.pointerId = null;
    if (drag.moved) {
      const c = carouselRef.current;
      if (c) {
        const center = c.scrollLeft + c.clientWidth / 2;
        let closestIdx = selectedIndex;
        let minDist = Number.POSITIVE_INFINITY;
        slideRefs.current.forEach((slide, idx) => {
          if (!slide) return;
          const dist = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - center);
          if (dist < minDist) {
            minDist = dist;
            closestIdx = idx;
          }
        });
        scrollToSlide(closestIdx);
      }
      window.setTimeout(() => {
        dragStateRef.current.moved = false;
      }, 60);
    }
  };

  const getOrBuildBlob = async (bgId: StoryBackgroundId): Promise<Blob> => {
    const existing = blobCacheRef.current.get(bgId);
    if (existing) return existing;
    const blob = await generateChristmasStoryBlob(session, metrics, bgId);
    blobCacheRef.current.set(bgId, blob);
    return blob;
  };

  const handleShareInstagramStory = async () => {
    setBusyAction('story');
    setFeedback(null);
    try {
      const blob = await getOrBuildBlob(selectedBg);
      const file = new File([blob], `echo-box-arvore-2026-${selectedBg}.png`, {
        type: 'image/png',
      });

      const shareData: ShareData = {
        files: [file],
        title: 'Echo Box — Árvore de Natal 2026',
        text: `12 Days of Christmas concluído no Echo Box em ${formatDuration(session.elapsedMs, true)}!`,
      };

      if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
        await navigator.share(shareData);
        setFeedback('Pronto! Selecione Instagram Stories para publicar.');
      } else {
        downloadStoryBlob(blob, session.athleteName, selectedBg);
        setFeedback('Card 9:16 salvo! Abra o Instagram e publique nos seus Stories.');
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setFeedback(null);
      } else {
        setFeedback('Não foi possível abrir o compartilhamento. Tente baixar o card abaixo.');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadCard = async () => {
    setBusyAction('download');
    setFeedback(null);
    try {
      const blob = await getOrBuildBlob(selectedBg);
      downloadStoryBlob(blob, session.athleteName, selectedBg);
      setFeedback('Imagem 9:16 salva na galeria! Pronta para postar nos Stories.');
    } catch {
      setFeedback('Não foi possível gerar a imagem agora. Tente novamente.');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="pt-safe pb-safe flex min-h-dvh flex-col bg-[#09090B] text-[#FAFAFA]">
      <main className="animate-plate-enter mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-4 pb-8 text-center">
        {/* Clean Airy Trophy Header (Zero Nested Boxes) */}
        <div className="mx-auto flex justify-center">
          <EchoLogo size="md" />
        </div>

        <p className="mt-3 inline-flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tempo registrado no Echo Box</span>
        </p>

        <h1 className="font-display mt-1.5 text-4xl leading-none font-extrabold tracking-tight text-white">
          {metrics.allDone ? 'ÁRVORE CONCLUÍDA!' : 'TREINO FINALIZADO!'}
        </h1>
        <p className="mt-1 text-base font-bold text-[#F5C518]">{session.athleteName}</p>

        {/* Floating Official Time */}
        <div className="mt-5">
          <p className="text-[11px] font-bold tracking-[0.16em] text-[#A1A1AA] uppercase">
            Tempo oficial
          </p>
          <p className="font-display mt-1 text-7xl leading-none font-extrabold tracking-tight text-[#F5C518] tabular-nums">
            {formatDuration(session.elapsedMs, true)}
          </p>
          <p className="mt-1.5 text-xs text-[#71717A] tabular-nums">
            Início {formatClockTime(session.startedAt)}
            {session.finishedAt ? ` · Fim ${formatClockTime(session.finishedAt)}` : ''}
          </p>
        </div>

        {/* Clean Borderless 3-Column Metrics Separated by Hairlines */}
        <div className="mt-5 grid grid-cols-3 divide-x divide-white/10 border-y border-white/10 py-3.5">
          <div>
            <p className="font-display text-3xl leading-none font-extrabold text-white tabular-nums">
              {metrics.completedReps}
            </p>
            <p className="mt-1 text-[11px] font-medium text-[#A1A1AA]">Repetições</p>
          </div>
          <div>
            <p className="font-display text-3xl leading-none font-extrabold text-white tabular-nums">
              {metrics.completedRounds}/{TOTAL_ROUNDS}
            </p>
            <p className="mt-1 text-[11px] font-medium text-[#A1A1AA]">Rounds</p>
          </div>
          <div>
            <p
              className={`font-display text-3xl leading-none font-extrabold tabular-nums ${
                metrics.allDone ? 'text-emerald-400' : 'text-[#F5C518]'
              }`}
            >
              {metrics.progressPercent}%
            </p>
            <p className="mt-1 text-[11px] font-medium text-[#A1A1AA]">Concluído</p>
          </div>
        </div>

        {/* Open Story Carousel Section (No Heavy Box) */}
        <section aria-labelledby="share-section-title" className="mt-6 text-left">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h2
              id="share-section-title"
              className="font-display text-xl font-extrabold tracking-wide text-white"
            >
              Compartilhar nos Stories
            </h2>
            <span className="text-[11px] font-semibold text-[#A1A1AA]">
              Arraste para escolher
            </span>
          </div>

          {/* Center-Peek Horizontal Carousel */}
          <div className="relative -mx-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#09090B] to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#09090B] to-transparent"
            />

            <div
              ref={carouselRef}
              role="radiogroup"
              aria-label="Escolher arte de fundo para o Story"
              onScroll={handleCarouselScroll}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              className="no-scrollbar flex cursor-grab snap-x snap-mandatory items-center gap-3 overflow-x-auto px-[calc(50%-98px)] py-2 select-none active:cursor-grabbing sm:px-[calc(50%-108px)]"
            >
              {STORY_BACKGROUNDS.map((bg, idx) => {
                const isSelected = idx === selectedIndex;
                const renderedUrl = previewUrls[bg.id];
                return (
                  <button
                    key={bg.id}
                    ref={(el) => {
                      slideRefs.current[idx] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={`Arte ${bg.label} (${idx + 1} de ${STORY_BACKGROUNDS.length})`}
                    onClick={() => {
                      if (dragStateRef.current.moved) return;
                      scrollToSlide(idx);
                    }}
                    className={`relative w-[196px] shrink-0 snap-center overflow-hidden rounded-2xl bg-[#071412] transition-[transform,opacity,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] sm:w-[216px] ${
                      isSelected
                        ? 'z-10 scale-100 opacity-100 shadow-[0_18px_42px_rgba(0,0,0,0.85)]'
                        : 'scale-[0.86] opacity-40 hover:opacity-75'
                    }`}
                  >
                    <div className="aspect-[9/16] w-full overflow-hidden">
                      <img
                        src={renderedUrl ?? bg.thumbSrc}
                        alt={`Prévia Story — ${bg.label}`}
                        draggable={false}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    {isSelected && !renderedUrl ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                        <span className="rounded-full bg-[#09090B]/90 px-3 py-1 text-[11px] font-bold text-[#F5C518]">
                          Renderizando…
                        </span>
                      </div>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clean Carousel Controls (>=44px touch targets) */}
          <div className="mt-2 flex items-center justify-between">
            <button
              type="button"
              disabled={selectedIndex === 0}
              onClick={() => scrollToSlide(selectedIndex - 1)}
              aria-label="Arte anterior"
              className="flex h-11 w-11 items-center justify-center rounded-full text-[#D4D4D8] transition-[background-color,color,transform] duration-150 hover:bg-white/10 hover:text-white active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] disabled:opacity-25"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="text-center">
              <p className="text-xs font-extrabold text-white">
                {activeBgOption.label}{' '}
                <span className="font-semibold text-[#A1A1AA] tabular-nums">
                  ({selectedIndex + 1}/{STORY_BACKGROUNDS.length})
                </span>
              </p>
              <div className="mt-1 flex items-center justify-center">
                {STORY_BACKGROUNDS.map((bg, idx) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => scrollToSlide(idx)}
                    aria-label={`Ir para ${bg.label}`}
                    className="flex h-7 items-center justify-center px-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
                  >
                    <span
                      className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                        idx === selectedIndex
                          ? 'w-5 bg-[#F5C518]'
                          : 'w-1.5 bg-[#3F3F4A] hover:bg-[#71717A]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={selectedIndex === STORY_BACKGROUNDS.length - 1}
              onClick={() => scrollToSlide(selectedIndex + 1)}
              aria-label="Próxima arte"
              className="flex h-11 w-11 items-center justify-center rounded-full text-[#D4D4D8] transition-[background-color,color,transform] duration-150 hover:bg-white/10 hover:text-white active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] disabled:opacity-25"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Primary Share Action + Quiet Secondary Actions */}
          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleShareInstagramStory()}
              className="flex h-14 w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-2xl bg-[#F5C518] px-4 font-display text-xl font-extrabold tracking-wide text-[#09090B] shadow-[0_10px_28px_rgba(245,197,24,0.22)] transition-[background-color,transform] duration-150 hover:bg-[#FFE042] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE042] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] disabled:opacity-60 sm:text-2xl"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#09090B]/90 p-1">
                <InstagramIcon className="h-6 w-6" />
              </span>
              <span>
                {busyAction === 'story' ? 'GERANDO STORY…' : 'POSTAR NO STORY'}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleDownloadCard()}
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-white/[0.06] px-3 text-xs font-bold text-[#E4E4E7] transition-[background-color,transform] duration-150 hover:bg-white/10 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] disabled:opacity-60"
              >
                <Download className="h-4 w-4 text-[#F5C518]" aria-hidden="true" />
                <span>{busyAction === 'download' ? 'Salvando…' : 'Baixar 9:16'}</span>
              </button>

              <button
                type="button"
                onClick={onStartNew}
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-white/[0.06] px-3 text-xs font-bold text-[#E4E4E7] transition-[background-color,transform] duration-150 hover:bg-white/10 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              >
                <RotateCcw className="h-4 w-4 text-[#A1A1AA]" aria-hidden="true" />
                <span>Novo treino</span>
              </button>
            </div>
          </div>

          <div aria-live="polite" className="min-h-0">
            {feedback ? (
              <p className="mt-3 text-center text-xs font-semibold text-[#F5C518]">
                {feedback}
              </p>
            ) : null}
          </div>
        </section>
      </main>
    </div>
  );
}

export default WorkoutComplete;
