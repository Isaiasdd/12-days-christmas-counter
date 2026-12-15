import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { CountdownScreen } from './components/CountdownScreen';
import { SetupScreen } from './components/SetupScreen';
import { WorkoutTracker } from './components/WorkoutTracker';
import { useWorkoutSession } from './hooks/useWorkoutSession';
import { unlockTimerAudio } from './lib/audio';
import { saveLastAthleteName } from './lib/storage';

// Lazy-load heavy secondary routes/screens (vercel-react-best-practices: bundle-dynamic-imports)
const RankingBoard = lazy(() => import('./components/RankingBoard'));
const loadWorkoutComplete = () => import('./components/WorkoutComplete');
const WorkoutComplete = lazy(loadWorkoutComplete);

type AppRoute = 'workout' | 'ranking';

function parseRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return 'workout';
  const hash = window.location.hash.toLowerCase();
  const pathname = window.location.pathname.toLowerCase();
  if (
    hash.startsWith('#/ranking') ||
    hash === '#ranking' ||
    /\/ranking\/?$/.test(pathname)
  ) {
    return 'ranking';
  }
  return 'workout';
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromLocation());
  const [pendingAthleteName, setPendingAthleteName] = useState<string | null>(null);
  const pendingAthleteRef = useRef<string | null>(null);
  pendingAthleteRef.current = pendingAthleteName;

  const {
    session,
    metrics,
    syncState,
    undoStacks,
    startWorkout,
    addReps,
    undoStage,
    toggleStageComplete,
    completeRound,
    finishWorkout,
    abandonWorkout,
    startNewAfterFinish,
  } = useWorkoutSession();

  useEffect(() => {
    const syncRoute = () => setRoute(parseRouteFromLocation());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  // Preload WorkoutComplete chunk once athlete nears finish (bundle-preload)
  const nearFinish = Boolean(metrics && metrics.progressPercent >= 80);
  useEffect(() => {
    if (nearFinish) {
      void loadWorkoutComplete();
    }
  }, [nearFinish]);

  const handleRequestStart = useCallback(async (athleteName: string) => {
    unlockTimerAudio();
    saveLastAthleteName(athleteName);
    setPendingAthleteName(athleteName.trim());
  }, []);

  const handleCountdownComplete = useCallback(() => {
    const name = pendingAthleteRef.current;
    if (!name) return;
    pendingAthleteRef.current = null;
    setPendingAthleteName(null);
    void startWorkout(name);
  }, [startWorkout]);

  const handleCountdownCancel = useCallback(() => {
    setPendingAthleteName(null);
  }, []);

  if (route === 'ranking') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-dvh items-center justify-center bg-[#061310] font-display text-2xl font-extrabold text-[#F5C518]">
            Carregando Ranking…
          </div>
        }
      >
        <RankingBoard />
      </Suspense>
    );
  }

  if (pendingAthleteName) {
    return (
      <CountdownScreen
        athleteName={pendingAthleteName}
        durationSeconds={10}
        onComplete={handleCountdownComplete}
        onCancel={handleCountdownCancel}
      />
    );
  }

  if (!session || !metrics) {
    return <SetupScreen onStart={handleRequestStart} />;
  }

  if (session.status === 'completed') {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-dvh items-center justify-center bg-[#09090B] font-display text-2xl font-extrabold text-[#F5C518]">
            Preparando resultado…
          </div>
        }
      >
        <WorkoutComplete
          session={session}
          metrics={metrics}
          onStartNew={startNewAfterFinish}
        />
      </Suspense>
    );
  }

  return (
    <WorkoutTracker
      session={session}
      metrics={metrics}
      syncState={syncState}
      undoStacks={undoStacks}
      onAddReps={addReps}
      onUndoStage={undoStage}
      onToggleStage={toggleStageComplete}
      onCompleteRound={completeRound}
      onFinishWorkout={finishWorkout}
      onAbandonWorkout={abandonWorkout}
    />
  );
}

export default App;
