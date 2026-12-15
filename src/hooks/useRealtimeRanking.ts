import { useCallback, useEffect, useMemo, useState } from 'react';
import { loadLocalFallbackRanking } from '../lib/storage';
import { fetchAllSessions, getSupabaseClient } from '../lib/supabase';
import type { ChristmasSessionRecord } from '../types/christmas';

export type RealtimeConnectionStatus = 'connecting' | 'live' | 'reconnecting';

function isFullFinisher(s: ChristmasSessionRecord): boolean {
  return s.status === 'completed' && s.completed_reps >= s.total_reps;
}

function sortSessionsForRanking(list: ChristmasSessionRecord[]): ChristmasSessionRecord[] {
  return [...list].sort((a, b) => {
    const aFull = isFullFinisher(a);
    const bFull = isFullFinisher(b);

    // 1. Full 100% finishers always rank ahead of partial finishers and in-progress athletes
    if (aFull && !bFull) return -1;
    if (bFull && !aFull) return 1;

    // 2. Among 100% finishers: fastest official time first
    if (aFull && bFull) {
      if (a.elapsed_ms !== b.elapsed_ms) return a.elapsed_ms - b.elapsed_ms;
      return Date.parse(a.started_at) - Date.parse(b.started_at);
    }

    // 3. Among everyone else (in-progress or stopped early / time-capped):
    //    most reps completed first, then highest progress %, then fastest elapsed / earliest start
    if (b.completed_reps !== a.completed_reps) {
      return b.completed_reps - a.completed_reps;
    }
    if (b.progress_percent !== a.progress_percent) {
      return b.progress_percent - a.progress_percent;
    }
    if (a.status === 'completed' && b.status === 'completed' && a.elapsed_ms !== b.elapsed_ms) {
      return a.elapsed_ms - b.elapsed_ms;
    }
    return Date.parse(a.started_at) - Date.parse(b.started_at);
  });
}

export function useRealtimeRanking() {
  const [sessions, setSessions] = useState<ChristmasSessionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] =
    useState<RealtimeConnectionStatus>('connecting');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const loadData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    const { data, error: fetchError } = await fetchAllSessions();
    if (fetchError) {
      setError(fetchError);
      const fallback = loadLocalFallbackRanking().filter((s) => s.status !== 'abandoned');
      if (fallback.length > 0) {
        setSessions(fallback);
      }
    } else {
      setError(null);
      setSessions(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData(true);

    const supabase = getSupabaseClient();
    const channel = supabase
      .channel('echo-box-christmas-ranking')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'christmas_sessions' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const deletedId = (payload.old as { id?: string })?.id;
            if (!deletedId) return;
            setSessions((prev) => prev.filter((item) => item.id !== deletedId));
            return;
          }

          const incoming = payload.new as ChristmasSessionRecord | undefined;
          if (!incoming || !incoming.id) return;

          setSessions((prev) => {
            if (incoming.status === 'abandoned') {
              return prev.filter((item) => item.id !== incoming.id);
            }
            const exists = prev.some((item) => item.id === incoming.id);
            if (exists) {
              return prev.map((item) => (item.id === incoming.id ? incoming : item));
            }
            return [incoming, ...prev];
          });
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnectionStatus('live');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setConnectionStatus('reconnecting');
        }
      });

    // Periodic safety refresh for wall TV displays running for hours
    const resyncInterval = window.setInterval(() => {
      void loadData(false);
    }, 20000);

    return () => {
      window.clearInterval(resyncInterval);
      void supabase.removeChannel(channel);
    };
  }, [loadData]);

  // Live 1-second tick for active athletes' timers on TV
  const hasActiveAthletes = useMemo(
    () => sessions.some((s) => s.status === 'in_progress'),
    [sessions],
  );

  useEffect(() => {
    if (!hasActiveAthletes) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [hasActiveAthletes]);

  const sortedSessions = useMemo(() => sortSessionsForRanking(sessions), [sessions]);

  const counts = useMemo(() => {
    let active = 0;
    let completed = 0;
    for (const s of sortedSessions) {
      if (s.status === 'completed') completed++;
      else if (s.status === 'in_progress') active++;
    }
    return { total: sortedSessions.length, active, completed };
  }, [sortedSessions]);

  return {
    sessions: sortedSessions,
    counts,
    loading,
    error,
    connectionStatus,
    nowMs,
    refresh: () => loadData(false),
  };
}
