export type SessionStatus = 'in_progress' | 'completed' | 'abandoned';

export type MovementCategory = 'barbell' | 'gymnastics' | 'dumbbell' | 'box' | 'ball';

export interface MovementDefinition {
  number: number;
  name: string;
  shortName: string;
  category: MovementCategory;
}

export interface StageDefinition {
  id: string;
  round: number;
  movementNumber: number;
  movementName: string;
  shortName: string;
  category: MovementCategory;
  target: number;
  orderInRound: number;
  label: string;
}

export interface StageProgress {
  id: string;
  completedReps: number;
  completed: boolean;
  completedAt?: string;
}

export interface LocalWorkoutSession {
  id: string;
  athleteName: string;
  status: SessionStatus;
  startedAt: string;
  finishedAt: string | null;
  elapsedMs: number;
  stagesState: StageProgress[];
  syncedToRemote: boolean;
}

export interface ChristmasSessionRecord {
  id: string;
  athlete_name: string;
  status: SessionStatus;
  started_at: string;
  finished_at: string | null;
  elapsed_ms: number;
  current_round: number;
  completed_rounds: number;
  current_stage_index: number;
  current_stage_label: string;
  completed_stages: number;
  total_stages: number;
  completed_reps: number;
  total_reps: number;
  progress_percent: number;
  stages_state: StageProgress[];
  updated_at: string;
}
