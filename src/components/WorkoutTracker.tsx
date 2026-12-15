import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Flag,
  Lock,
  RotateCcw,
  Undo2,
  WifiOff,
} from 'lucide-react';
import {
  getRoundTotalReps,
  STAGES_BY_ROUND,
  TOTAL_ROUNDS,
  type WorkoutMetrics,
} from '../data/christmasWorkout';
import { useWakeLock } from '../hooks/useWakeLock';
import type { SyncState } from '../hooks/useWorkoutSession';
import type {
  LocalWorkoutSession,
  StageDefinition,
  StageProgress,
} from '../types/christmas';
import { EchoLogo } from './EchoLogo';
import { LiveClock } from './LiveClock';

interface WorkoutTrackerProps {
  session: LocalWorkoutSession;
  metrics: WorkoutMetrics;
  syncState: SyncState;
  undoStacks: Record<string, number[]>;
  onAddReps: (stageId: string, delta: number) => void;
  onUndoStage: (stageId: string) => void;
  onToggleStage: (stageId: string) => void;
  onCompleteRound: (roundNumber: number) => void;
  onFinishWorkout: (markAllRemainingComplete: boolean) => void;
  onAbandonWorkout: () => Promise<void>;
}

export function WorkoutTracker({
  session,
  metrics,
  syncState,
  undoStacks,
  onAddReps,
  onUndoStage,
  onToggleStage,
  onCompleteRound,
  onFinishWorkout,
  onAbandonWorkout,
}: WorkoutTrackerProps) {
  useWakeLock(true);

  const [selectedRound, setSelectedRound] = useState<number>(() => metrics.currentRound);
  const [modal, setModal] = useState<'none' | 'abandon' | 'finish_early'>('none');
  const [roundToast, setRoundToast] = useState<string | null>(null);
  const activeStageCardRef = useRef<HTMLElement | null>(null);
  const prevNextStageRef = useRef<string | null>(null);
  const roundPillRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const stageProgressMap = useMemo(() => {
    const map = new Map<string, StageProgress>();
    for (const s of session.stagesState) {
      map.set(s.id, s);
    }
    return map;
  }, [session.stagesState]);

  const roundSummaries = useMemo(() => {
    const list: Array<{
      round: number;
      stages: readonly StageDefinition[];
      done: boolean;
      started: boolean;
      repsDone: number;
      repsTarget: number;
      stagesDone: number;
    }> = [];

    for (let r = 1; r <= TOTAL_ROUNDS; r++) {
      const stages = STAGES_BY_ROUND.get(r)!;
      let repsDone = 0;
      let stagesDone = 0;
      for (const s of stages) {
        const st = stageProgressMap.get(s.id);
        const done = Boolean(st?.completed);
        repsDone += done ? s.target : Math.min(s.target, st?.completedReps ?? 0);
        if (done) stagesDone++;
      }
      const repsTarget = getRoundTotalReps(r);
      list.push({
        round: r,
        stages,
        done: stagesDone === stages.length,
        started: repsDone > 0,
        repsDone,
        repsTarget,
        stagesDone,
      });
    }
    return list;
  }, [stageProgressMap]);

  // Close confirmation modals with Escape key
  useEffect(() => {
    if (modal === 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModal('none');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modal]);

  // Auto-advance to next incomplete round when selected round hits 100% + brief confirmation pill
  useEffect(() => {
    const current = roundSummaries.find((r) => r.round === selectedRound);
    if (current?.done) {
      const nextIncomplete = roundSummaries.find((r) => !r.done);
      if (nextIncomplete && nextIncomplete.round !== selectedRound) {
        setRoundToast(`Round ${current.round} concluído · Round ${nextIncomplete.round}`);
        setSelectedRound(nextIncomplete.round);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }, [roundSummaries, selectedRound]);

  useEffect(() => {
    if (!roundToast) return;
    const t = window.setTimeout(() => setRoundToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [roundToast]);

  // Keep selected round pill smoothly centered in the horizontal strip
  useEffect(() => {
    const pill = roundPillRefs.current[selectedRound - 1];
    pill?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [selectedRound]);

  const activeRoundData = useMemo(
    () => roundSummaries.find((r) => r.round === selectedRound) ?? roundSummaries[0],
    [roundSummaries, selectedRound],
  );

  // Round R is unlocked when R === 1 or Round R - 1 is already completed
  const activeRoundUnlocked = useMemo(() => {
    if (activeRoundData.round <= 1) return true;
    return Boolean(roundSummaries[activeRoundData.round - 2]?.done);
  }, [activeRoundData.round, roundSummaries]);

  // Identify the first incomplete movement in the selected round (descending order)
  const nextMovementStageId = useMemo(() => {
    if (!activeRoundUnlocked) return null;
    for (const st of activeRoundData.stages) {
      if (!stageProgressMap.get(st.id)?.completed) {
        return st.id;
      }
    }
    return null;
  }, [activeRoundData.stages, activeRoundUnlocked, stageProgressMap]);

  // Smoothly scroll newly unlocked active movement into thumb reach on long rounds
  useEffect(() => {
    if (
      nextMovementStageId &&
      prevNextStageRef.current &&
      prevNextStageRef.current !== nextMovementStageId
    ) {
      const prevRound = prevNextStageRef.current.split('_')[0];
      const nextRound = nextMovementStageId.split('_')[0];
      if (prevRound === nextRound) {
        activeStageCardRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }
    }
    prevNextStageRef.current = nextMovementStageId;
  }, [nextMovementStageId]);

  const handleFinishButtonClick = () => {
    if (metrics.allDone) {
      onFinishWorkout(true);
    } else {
      setModal('finish_early');
    }
  };

  return (
    <div className="min-h-dvh bg-[#09090B] pb-28 text-[#FAFAFA]">
      <a
        href="#main-workout"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#F5C518] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#09090B]"
      >
        Pular para o treino
      </a>

      {/* Slim Sticky Scoreboard Header */}
      <header className="pt-safe sticky top-0 z-30 bg-[#09090B]/92 backdrop-blur-md">
        <div className="mx-auto max-w-md px-5 pb-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <EchoLogo size="sm" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-bold text-white">
                    {session.athleteName}
                  </p>
                  {syncState === 'offline' ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-1.5 py-0.5 text-[10px] font-bold text-red-400"
                      aria-live="polite"
                    >
                      <WifiOff className="h-2.5 w-2.5" aria-hidden="true" />
                      Local
                    </span>
                  ) : (
                    <span
                      aria-label={syncState === 'syncing' ? 'Salvando' : 'Sincronizado'}
                      title={syncState === 'syncing' ? 'Salvando…' : 'Sincronizado'}
                      className={`h-2 w-2 shrink-0 rounded-full transition-colors ${
                        syncState === 'syncing'
                          ? 'animate-pulse bg-[#F5C518]'
                          : 'bg-emerald-400'
                      }`}
                    />
                  )}
                </div>
                <p className="text-xs font-semibold text-[#A1A1AA] tabular-nums">
                  {metrics.completedReps}/{metrics.totalReps} reps · {metrics.progressPercent}%
                </p>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <LiveClock
                startedAt={session.startedAt}
                running
                includeTenths
                className="font-display text-4xl leading-none font-extrabold tracking-tight text-[#F5C518] sm:text-5xl"
              />
            </div>
          </div>
        </div>

        {/* Flush 60fps Overall Progress Hairline */}
        <div
          className="h-1 w-full overflow-hidden bg-white/10"
          role="progressbar"
          aria-valuenow={metrics.progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso total da Árvore de Natal"
        >
          <div
            className="h-full w-full origin-left bg-[#F5C518] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ transform: `scaleX(${metrics.progressPercent / 100})` }}
          />
        </div>
      </header>

      {/* Main Athlete Flow */}
      <main id="main-workout" className="mx-auto max-w-md px-5 pt-4">
        {/* Compact Single-Row Horizontal Round Strip (R1..R12) */}
        <nav aria-label="Selecionar round" className="-mx-5 mb-4">
          <div
            role="tablist"
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-5 py-1"
          >
            {roundSummaries.map((r, idx) => {
              const isCurrent = r.round === activeRoundData.round;
              return (
                <button
                  key={r.round}
                  ref={(el) => {
                    roundPillRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  onClick={() => setSelectedRound(r.round)}
                  className={`flex h-10 shrink-0 items-center justify-center gap-1 rounded-full px-3.5 text-xs font-extrabold tabular-nums transition-[background-color,color,transform] duration-150 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] ${
                    isCurrent
                      ? r.done
                        ? 'bg-emerald-400 text-[#09090B]'
                        : 'bg-[#F5C518] text-[#09090B]'
                      : r.done
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : r.started
                          ? 'bg-[#F5C518]/15 text-[#F5C518]'
                          : 'bg-white/[0.05] text-[#A1A1AA] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {r.done ? <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" /> : null}
                  <span>R{r.round}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Non-blocking Round Advancement Feedback Pill */}
        {roundToast ? (
          <div
            role="status"
            aria-live="polite"
            className="animate-unlock-in mb-4 flex items-center justify-center gap-2 rounded-xl bg-emerald-500/15 px-3.5 py-2 text-xs font-extrabold text-emerald-300"
          >
            <Check className="h-4 w-4 shrink-0 stroke-[3]" aria-hidden="true" />
            <span>{roundToast}</span>
          </div>
        ) : null}

        {/* Clean Round Header (No enclosing box) */}
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl leading-none font-extrabold text-white tabular-nums">
              Round {activeRoundData.round}
              <span className="text-lg font-bold text-[#71717A]"> / {TOTAL_ROUNDS}</span>
            </h1>
            <p className="mt-1 text-xs font-semibold text-[#A1A1AA] tabular-nums">
              {activeRoundData.repsDone}/{activeRoundData.repsTarget} reps neste round
            </p>
          </div>

          {!activeRoundData.done ? (
            activeRoundUnlocked ? (
              <button
                type="button"
                onClick={() => onCompleteRound(activeRoundData.round)}
                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-white/[0.06] px-3.5 text-xs font-extrabold text-[#F5C518] transition-[background-color,transform] duration-150 hover:bg-white/10 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              >
                <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                <span>Fechar R{activeRoundData.round}</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#71717A]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Conclua o R{activeRoundData.round - 1}
              </span>
            )
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-400">
              <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
              Round concluído
            </span>
          )}
        </div>

        {/* Active Round's Descending Movement Stack (Hero Active Card + Clean Borderless Queue) */}
        <section
          key={activeRoundData.round}
          aria-label={`Movimentos do Round ${activeRoundData.round}`}
          className="animate-plate-enter space-y-2.5"
        >
          {activeRoundData.stages.map((stage, idx) => {
            const progress = stageProgressMap.get(stage.id);
            const completed = Boolean(progress?.completed);
            const prevStage = idx > 0 ? activeRoundData.stages[idx - 1] : null;
            const prevCompleted = prevStage
              ? Boolean(stageProgressMap.get(prevStage.id)?.completed)
              : true;
            const isLocked = !completed && (!activeRoundUnlocked || !prevCompleted);
            const isNext = stage.id === nextMovementStageId;
            return (
              <MovementStationCard
                key={stage.id}
                stage={stage}
                completedReps={progress?.completedReps ?? 0}
                completed={completed}
                isNext={isNext}
                isLocked={isLocked}
                canUndo={(undoStacks[stage.id]?.length ?? 0) > 0}
                activeCardRef={isNext ? activeStageCardRef : undefined}
                onAddReps={onAddReps}
                onUndo={onUndoStage}
                onToggleComplete={onToggleStage}
              />
            );
          })}
        </section>
      </main>

      {/* Soft-Fade Sticky Bottom Action Bar */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-[#09090B] via-[#09090B]/95 to-transparent px-5 pt-6">
        <div className="mx-auto flex w-full max-w-md items-center gap-2.5">
          <button
            type="button"
            onClick={() => setModal('abandon')}
            aria-label="Reiniciar treino"
            className="inline-flex h-13 shrink-0 items-center justify-center gap-2 rounded-xl bg-white/[0.06] px-4 text-sm font-bold text-[#A1A1AA] transition-[color,background-color,transform] duration-150 hover:bg-white/10 hover:text-red-400 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reiniciar</span>
          </button>

          <button
            type="button"
            onClick={handleFinishButtonClick}
            className={`flex h-13 flex-1 items-center justify-center gap-2 rounded-xl px-4 font-display text-xl font-extrabold tracking-wide transition-[background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] ${
              metrics.allDone
                ? 'bg-[#F5C518] text-[#09090B] shadow-[0_8px_24px_rgba(245,197,24,0.28)] hover:bg-[#FFE042]'
                : 'bg-[#1D1A0F] text-[#F5C518] hover:bg-[#272315]'
            }`}
          >
            <Flag className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">FINALIZAR ÁRVORE</span>
          </button>
        </div>
      </div>

      {/* Confirmation Modal: Abandon / Reset */}
      {modal === 'abandon' ? (
        <div
          className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="abandon-dialog-title"
          onClick={() => setModal('none')}
        >
          <div
            className="animate-modal-panel w-full max-w-sm rounded-2xl border border-white/10 bg-[#141417] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="abandon-dialog-title"
              className="font-display text-2xl font-extrabold text-white"
            >
              Reiniciar esta Árvore?
            </h3>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              O cronômetro atual e as repetições marcadas serão cancelados e removidos do painel do evento.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setModal('none')}
                className="h-12 rounded-xl bg-white/10 text-sm font-bold text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              >
                Continuar WOD
              </button>
              <button
                type="button"
                onClick={() => {
                  setModal('none');
                  void onAbandonWorkout();
                }}
                className="h-12 rounded-xl bg-red-600 text-sm font-bold text-white transition-colors hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                Sim, reiniciar
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Confirmation Modal: Finish Before 100% */}
      {modal === 'finish_early' ? (
        <div
          className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="finish-early-title"
          onClick={() => setModal('none')}
        >
          <div
            className="animate-modal-panel w-full max-w-sm rounded-2xl border border-white/10 bg-[#141417] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              id="finish-early-title"
              className="font-display text-2xl font-extrabold text-white"
            >
              Finalizar treino agora?
            </h3>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Você está com <strong className="text-white">{metrics.progressPercent}%</strong> marcado ({metrics.completedReps}/{metrics.totalReps} reps · {metrics.completedRounds}/{TOTAL_ROUNDS} rounds). Escolha como deseja encerrar:
            </p>
            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                autoFocus
                onClick={() => {
                  setModal('none');
                  onFinishWorkout(false);
                }}
                className="flex h-13 w-full flex-col items-center justify-center rounded-xl bg-[#F5C518] px-3 leading-tight text-[#09090B] transition-colors hover:bg-[#FFE042] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE042]"
              >
                <span className="font-display text-xl font-extrabold">
                  FINALIZAR COMO ESTÁ ({metrics.progressPercent}%)
                </span>
                <span className="text-[11px] font-bold text-[#09090B]/80 tabular-nums">
                  Salvar {metrics.completedReps}/{metrics.totalReps} reps e travar tempo
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setModal('none');
                  onFinishWorkout(true);
                }}
                className="h-12 w-full rounded-xl bg-[#1D1A0F] font-display text-lg font-extrabold text-[#F5C518] transition-colors hover:bg-[#272315] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              >
                MARCAR 100% E TRAVAR TEMPO
              </button>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="h-11 w-full rounded-xl bg-white/[0.06] text-sm font-bold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              >
                Voltar e continuar marcando
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface MovementStationCardProps {
  stage: StageDefinition;
  completedReps: number;
  completed: boolean;
  isNext: boolean;
  isLocked: boolean;
  canUndo: boolean;
  activeCardRef?: React.RefObject<HTMLElement | null>;
  onAddReps: (stageId: string, delta: number) => void;
  onUndo: (stageId: string) => void;
  onToggleComplete: (stageId: string) => void;
}

const MovementStationCard = memo(function MovementStationCard({
  stage,
  completedReps,
  completed,
  isNext,
  isLocked,
  canUndo,
  activeCardRef,
  onAddReps,
  onUndo,
  onToggleComplete,
}: MovementStationCardProps) {
  const safeDone = completed ? stage.target : Math.min(stage.target, completedReps);
  const remaining = Math.max(0, stage.target - safeDone);
  const pct = stage.target > 0 ? Math.min(100, Math.round((safeDone / stage.target) * 100)) : 0;

  // Ultra-clean borderless completed row
  if (completed) {
    return (
      <article className="flex items-center justify-between gap-3 border-b border-white/[0.07] py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="animate-check-pop flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-400">
            <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3
              translate="no"
              className="truncate font-display text-xl leading-none font-extrabold text-emerald-300/90 line-through decoration-emerald-400/50"
            >
              {stage.target} {stage.movementName}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleComplete(stage.id)}
          aria-label={`Desmarcar ${stage.movementName}`}
          title="Desmarcar"
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold text-[#A1A1AA] transition-colors hover:bg-white/5 hover:text-white active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Desfazer</span>
        </button>
      </article>
    );
  }

  // Ultra-clean borderless upcoming locked row
  if (isLocked) {
    return (
      <article
        aria-disabled="true"
        className="flex items-center justify-between gap-3 border-b border-white/[0.06] py-3 opacity-45 select-none"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="w-8 shrink-0 text-center font-display text-2xl leading-none font-extrabold text-[#A1A1AA] tabular-nums">
            {stage.target}
          </span>
          <h3
            translate="no"
            className="truncate font-display text-xl leading-none font-bold text-[#D4D4D8]"
          >
            {stage.movementName}
          </h3>
        </div>
        <Lock className="h-4 w-4 shrink-0 text-[#71717A]" aria-hidden="true" />
      </article>
    );
  }

  // Tailored tactile increments for rep targets 1..12
  const increments =
    stage.target === 1
      ? []
      : stage.target <= 4
        ? [1]
        : stage.target <= 9
          ? [1, 2]
          : [1, 5];

  // Hero Spotlight Card for the Active Movement (the ONLY elevated card in the stack!)
  return (
    <article
      ref={activeCardRef}
      className={`my-1 rounded-2xl bg-[#161510] p-4 shadow-[0_14px_36px_rgba(0,0,0,0.55)] ring-1 transition-[background-color,box-shadow] duration-200 ${
        isNext ? 'animate-unlock-in ring-[#F5C518]/65' : 'ring-white/10'
      }`}
    >
      {/* Top Row: Movement Identity + Clean Counter */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {isNext ? (
            <span className="inline-block text-[10px] font-extrabold tracking-[0.18em] text-[#F5C518] uppercase">
              Agora
            </span>
          ) : null}
          <h3
            translate="no"
            className="mt-0.5 font-display text-3xl leading-[0.95] font-extrabold text-white"
          >
            <span className="text-[#F5C518] tabular-nums">{stage.target}</span>{' '}
            {stage.movementName}
          </h3>
          <p className="mt-1.5 text-xs font-semibold text-[#A1A1AA] tabular-nums">
            {remaining === 1 ? 'Falta 1 rep' : `Faltam ${remaining} reps`}
          </p>
        </div>

        <div className="shrink-0 text-right tabular-nums">
          <p
            key={safeDone}
            className={`font-display text-4xl leading-none font-extrabold text-[#F5C518] ${
              safeDone > 0 ? 'animate-rep-bump' : ''
            }`}
          >
            {safeDone}
            <span className="text-lg font-bold text-[#71717A]">/{stage.target}</span>
          </p>
        </div>
      </div>

      {/* Slender 60fps Progress Bar */}
      <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full w-full origin-left rounded-full bg-[#F5C518] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>

      {/* Roomy Tactile Controls */}
      <div className="mt-4 flex items-center gap-2">
        {stage.target === 1 ? (
          <button
            type="button"
            onClick={() => onToggleComplete(stage.id)}
            className="flex h-13 flex-1 items-center justify-center gap-2 rounded-xl bg-[#F5C518] font-display text-xl font-extrabold tracking-wide text-[#09090B] transition-[background-color,transform] duration-100 hover:bg-[#FFE042] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE042]"
          >
            <Check className="h-5 w-5 stroke-[3]" aria-hidden="true" />
            <span>CONCLUIR 1 REP</span>
          </button>
        ) : (
          <>
            <div
              className={`grid flex-1 gap-2 ${
                increments.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
              }`}
            >
              {increments.map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => onAddReps(stage.id, step)}
                  aria-label={`Adicionar ${step} ${stage.movementName}`}
                  className="flex h-13 items-center justify-center rounded-xl bg-white/[0.08] font-display text-2xl font-extrabold text-[#F5C518] tabular-nums transition-[background-color,transform] duration-100 hover:bg-white/[0.14] active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
                >
                  +{step}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={!canUndo}
              onClick={() => onUndo(stage.id)}
              aria-label={`Desfazer última marcação de ${stage.movementName}`}
              title="Desfazer"
              className="flex h-13 w-12 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-[#D4D4D8] transition-[background-color,color,transform] duration-100 hover:bg-white/10 hover:text-white active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518] disabled:opacity-25"
            >
              <Undo2 className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onToggleComplete(stage.id)}
              aria-label={`Concluir todos os ${stage.target} ${stage.movementName}`}
              title={`Concluir ${stage.target} reps`}
              className="flex h-13 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#F5C518] px-4 font-display text-lg font-extrabold text-[#09090B] transition-[background-color,transform] duration-100 hover:bg-[#FFE042] active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE042]"
            >
              <Check className="h-5 w-5 stroke-[3]" aria-hidden="true" />
              <span>FEITO</span>
            </button>
          </>
        )}
      </div>
    </article>
  );
});
