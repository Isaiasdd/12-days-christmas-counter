import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { computeWorkoutMetrics } from '../data/christmasWorkout';
import type { ChristmasSessionRecord, LocalWorkoutSession } from '../types/christmas';
import { getOrCreateClientToken, upsertLocalFallbackSession } from './storage';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://rfxpuazdmjjlirugirym.supabase.co';
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_eNlXsoprwmPzfDKDOqloqw_7daMAf8t';

const PUBLIC_COLUMNS =
  'id, athlete_name, status, started_at, finished_at, elapsed_ms, current_round, completed_rounds, current_stage_index, current_stage_label, completed_stages, total_stages, completed_reps, total_reps, progress_percent, stages_state, updated_at';

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const clientToken = getOrCreateClientToken();
  cachedClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
    global: {
      headers: {
        'x-session-token': clientToken,
      },
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });

  return cachedClient;
}

export function buildRecordFromLocal(session: LocalWorkoutSession): ChristmasSessionRecord {
  const metrics = computeWorkoutMetrics(session.stagesState);
  return {
    id: session.id,
    athlete_name: session.athleteName,
    status: session.status,
    started_at: session.startedAt,
    finished_at: session.finishedAt,
    elapsed_ms: session.elapsedMs,
    current_round: metrics.currentRound,
    completed_rounds: metrics.completedRounds,
    current_stage_index: metrics.currentStageIndex,
    current_stage_label: metrics.currentStageLabel,
    completed_stages: metrics.completedStages,
    total_stages: metrics.totalStages,
    completed_reps: metrics.completedReps,
    total_reps: metrics.totalReps,
    progress_percent: metrics.progressPercent,
    stages_state: session.stagesState,
    updated_at: new Date().toISOString(),
  };
}

export async function createRemoteSession(
  session: LocalWorkoutSession,
): Promise<{ ok: boolean; error?: string }> {
  const record = buildRecordFromLocal(session);
  upsertLocalFallbackSession(record);

  try {
    const supabase = getSupabaseClient();
    const clientToken = getOrCreateClientToken();

    const { error } = await supabase.from('christmas_sessions').insert({
      id: record.id,
      athlete_name: record.athlete_name,
      status: record.status,
      started_at: record.started_at,
      finished_at: record.finished_at,
      elapsed_ms: record.elapsed_ms,
      current_round: record.current_round,
      completed_rounds: record.completed_rounds,
      current_stage_index: record.current_stage_index,
      current_stage_label: record.current_stage_label,
      completed_stages: record.completed_stages,
      total_stages: record.total_stages,
      completed_reps: record.completed_reps,
      total_reps: record.total_reps,
      progress_percent: record.progress_percent,
      stages_state: record.stages_state,
      client_token: clientToken,
    });

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Erro de conexão' };
  }
}

export async function syncRemoteSession(
  session: LocalWorkoutSession,
): Promise<{ ok: boolean; error?: string }> {
  const record = buildRecordFromLocal(session);
  upsertLocalFallbackSession(record);

  try {
    const supabase = getSupabaseClient();

    if (!session.syncedToRemote) {
      const created = await createRemoteSession(session);
      if (created.ok) return created;
    }

    const { error } = await supabase
      .from('christmas_sessions')
      .update({
        status: record.status,
        finished_at: record.finished_at,
        elapsed_ms: record.elapsed_ms,
        current_round: record.current_round,
        completed_rounds: record.completed_rounds,
        current_stage_index: record.current_stage_index,
        current_stage_label: record.current_stage_label,
        completed_stages: record.completed_stages,
        total_stages: record.total_stages,
        completed_reps: record.completed_reps,
        total_reps: record.total_reps,
        progress_percent: record.progress_percent,
        stages_state: record.stages_state,
      })
      .eq('id', record.id);

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Erro de conexão' };
  }
}

export async function fetchAllSessions(): Promise<{
  data: ChristmasSessionRecord[];
  error?: string;
}> {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('christmas_sessions')
      .select(PUBLIC_COLUMNS)
      .neq('status', 'abandoned')
      .order('started_at', { ascending: false })
      .limit(200);

    if (error) {
      return { data: [], error: error.message };
    }
    return { data: (data ?? []) as ChristmasSessionRecord[] };
  } catch (err) {
    return {
      data: [],
      error: err instanceof Error ? err.message : 'Erro de conexão',
    };
  }
}
