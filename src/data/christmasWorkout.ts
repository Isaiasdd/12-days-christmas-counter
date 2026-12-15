import type {
  MovementDefinition,
  StageDefinition,
  StageProgress,
} from '../types/christmas';

export const TOTAL_ROUNDS = 12;

export const TREE_MOVEMENTS: readonly MovementDefinition[] = [
  { number: 1, name: 'Macho Man Complex', shortName: 'Macho Man', category: 'barbell' },
  { number: 2, name: 'BMU / Pull-Up', shortName: 'BMU / Pull-Up', category: 'gymnastics' },
  { number: 3, name: 'T2B / Leg Raise', shortName: 'T2B / Leg Raise', category: 'gymnastics' },
  { number: 4, name: 'HSPU / Z-Press', shortName: 'HSPU / Z-Press', category: 'gymnastics' },
  { number: 5, name: 'Push-Up', shortName: 'Push-Up', category: 'gymnastics' },
  { number: 6, name: 'DB Floor Press', shortName: 'DB Floor Press', category: 'dumbbell' },
  { number: 7, name: 'Box Jump Over', shortName: 'Box Jump Over', category: 'box' },
  { number: 8, name: 'Burpee Box Jump', shortName: 'Burpee Box', category: 'box' },
  { number: 9, name: 'DB Reverse Lunge', shortName: 'DB Rev. Lunge', category: 'dumbbell' },
  { number: 10, name: 'DB Thruster', shortName: 'DB Thruster', category: 'dumbbell' },
  { number: 11, name: 'DB Devil Press', shortName: 'DB Devil Press', category: 'dumbbell' },
  { number: 12, name: 'Wall Ball', shortName: 'Wall Ball', category: 'ball' },
] as const;

export const MOVEMENT_BY_NUMBER: ReadonlyMap<number, MovementDefinition> = new Map(
  TREE_MOVEMENTS.map((m) => [m.number, m]),
);

/**
 * Generates all 78 stages across 12 rounds.
 * Every round starts at its highest movement number (R) and descends down to 1:
 *   Round 1: 1
 *   Round 2: 2 -> 1
 *   Round 3: 3 -> 2 -> 1
 *   ...
 *   Round 12: 12 -> 11 -> ... -> 1
 */
function buildAllStages(): StageDefinition[] {
  const stages: StageDefinition[] = [];
  for (let round = 1; round <= TOTAL_ROUNDS; round++) {
    let orderInRound = 1;
    for (let movementNumber = round; movementNumber >= 1; movementNumber--) {
      const mov = MOVEMENT_BY_NUMBER.get(movementNumber)!;
      stages.push({
        id: `r${round}_m${movementNumber}`,
        round,
        movementNumber,
        movementName: mov.name,
        shortName: mov.shortName,
        category: mov.category,
        target: movementNumber,
        orderInRound,
        label: `R${round} • ${movementNumber} ${mov.name}`,
      });
      orderInRound++;
    }
  }
  return stages;
}

export const CHRISTMAS_STAGES: readonly StageDefinition[] = buildAllStages();

export const STAGE_BY_ID: ReadonlyMap<string, StageDefinition> = new Map(
  CHRISTMAS_STAGES.map((s) => [s.id, s]),
);

export const STAGE_INDEX_BY_ID: ReadonlyMap<string, number> = new Map(
  CHRISTMAS_STAGES.map((s, idx) => [s.id, idx]),
);

export const STAGES_BY_ROUND: ReadonlyMap<number, readonly StageDefinition[]> = (() => {
  const map = new Map<number, StageDefinition[]>();
  for (let r = 1; r <= TOTAL_ROUNDS; r++) {
    map.set(r, []);
  }
  for (const stage of CHRISTMAS_STAGES) {
    map.get(stage.round)!.push(stage);
  }
  return map;
})();

export const TOTAL_STAGES = CHRISTMAS_STAGES.length; // 78
export const TOTAL_REPS = CHRISTMAS_STAGES.reduce((acc, s) => acc + s.target, 0); // 364

export function getRoundTotalReps(round: number): number {
  return (round * (round + 1)) / 2;
}

export function createInitialStagesState(): StageProgress[] {
  return CHRISTMAS_STAGES.map((stage) => ({
    id: stage.id,
    completedReps: 0,
    completed: false,
  }));
}

export interface WorkoutMetrics {
  completedReps: number;
  totalReps: number;
  remainingReps: number;
  completedStages: number;
  totalStages: number;
  completedRounds: number;
  totalRounds: number;
  currentRound: number;
  currentStageIndex: number;
  currentStageLabel: string;
  progressPercent: number;
  allDone: boolean;
}

export function computeWorkoutMetrics(stagesState: StageProgress[]): WorkoutMetrics {
  const progressMap = new Map<string, StageProgress>();
  for (const st of stagesState) {
    progressMap.set(st.id, st);
  }

  let completedReps = 0;
  let completedStages = 0;
  let firstIncompleteIndex = -1;

  for (let i = 0; i < CHRISTMAS_STAGES.length; i++) {
    const def = CHRISTMAS_STAGES[i];
    const st = progressMap.get(def.id);
    const done = Boolean(st?.completed);
    const reps = done ? def.target : Math.min(def.target, Math.max(0, st?.completedReps ?? 0));

    completedReps += reps;
    if (done) {
      completedStages++;
    } else if (firstIncompleteIndex === -1) {
      firstIncompleteIndex = i;
    }
  }

  let completedRounds = 0;
  let firstIncompleteRound = TOTAL_ROUNDS;
  let foundIncompleteRound = false;

  for (let r = 1; r <= TOTAL_ROUNDS; r++) {
    const roundStages = STAGES_BY_ROUND.get(r)!;
    const roundDone = roundStages.every((def) => Boolean(progressMap.get(def.id)?.completed));
    if (roundDone) {
      completedRounds++;
    } else if (!foundIncompleteRound) {
      firstIncompleteRound = r;
      foundIncompleteRound = true;
    }
  }

  const allDone = completedStages === TOTAL_STAGES;
  const currentStageIndex = allDone ? TOTAL_STAGES : Math.max(0, firstIncompleteIndex);
  const currentStage =
    allDone || firstIncompleteIndex === -1
      ? null
      : CHRISTMAS_STAGES[firstIncompleteIndex];

  const currentStageLabel = allDone
    ? 'Árvore concluída!'
    : currentStage
      ? `R${currentStage.round} • ${currentStage.movementNumber} ${currentStage.movementName}`
      : 'R1 • 1 Macho Man Complex';

  const progressPercent =
    TOTAL_REPS > 0 ? Math.min(100, Math.round((completedReps / TOTAL_REPS) * 100)) : 0;

  return {
    completedReps,
    totalReps: TOTAL_REPS,
    remainingReps: Math.max(0, TOTAL_REPS - completedReps),
    completedStages,
    totalStages: TOTAL_STAGES,
    completedRounds,
    totalRounds: TOTAL_ROUNDS,
    currentRound: allDone ? TOTAL_ROUNDS : firstIncompleteRound,
    currentStageIndex,
    currentStageLabel,
    progressPercent: allDone ? 100 : progressPercent,
    allDone,
  };
}
