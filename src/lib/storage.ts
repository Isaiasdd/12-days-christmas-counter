import type { ChristmasSessionRecord, LocalWorkoutSession } from '../types/christmas';

const CLIENT_TOKEN_KEY = 'echobox_christmas_2026_client_token_v1';
const ACTIVE_SESSION_KEY = 'echobox_christmas_2026_active_session_v1';
const LAST_NAME_KEY = 'echobox_christmas_2026_last_name_v1';
const LOCAL_HISTORY_KEY = 'echobox_christmas_2026_local_history_v1';

// In-memory read caches (vercel-react-best-practices: js-cache-storage)
let cachedClientToken: string | null = null;
let cachedLastName: string | null = null;
let cachedLocalHistory: ChristmasSessionRecord[] | null = null;

export function getOrCreateClientToken(): string {
  if (cachedClientToken) return cachedClientToken;
  try {
    const existing = localStorage.getItem(CLIENT_TOKEN_KEY);
    if (existing && existing.length >= 16) {
      cachedClientToken = existing;
      return existing;
    }
    const generated =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(CLIENT_TOKEN_KEY, generated);
    cachedClientToken = generated;
    return generated;
  } catch {
    const fallback = `fallback-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    cachedClientToken = fallback;
    return fallback;
  }
}

export function loadActiveSession(): LocalWorkoutSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LocalWorkoutSession;
  } catch {
    return null;
  }
}

export function saveActiveSession(session: LocalWorkoutSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
      return;
    }
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLastAthleteName(): string {
  if (cachedLastName !== null) return cachedLastName;
  try {
    cachedLastName = localStorage.getItem(LAST_NAME_KEY) ?? '';
    return cachedLastName;
  } catch {
    return '';
  }
}

export function saveLastAthleteName(name: string): void {
  const clean = name.trim();
  cachedLastName = clean;
  try {
    localStorage.setItem(LAST_NAME_KEY, clean);
  } catch {
    // Ignore
  }
}

export function loadLocalFallbackRanking(): ChristmasSessionRecord[] {
  if (cachedLocalHistory !== null) return cachedLocalHistory;
  try {
    const raw = localStorage.getItem(LOCAL_HISTORY_KEY);
    if (!raw) {
      cachedLocalHistory = [];
      return cachedLocalHistory;
    }
    cachedLocalHistory = JSON.parse(raw) as ChristmasSessionRecord[];
    return cachedLocalHistory;
  } catch {
    return [];
  }
}

export function upsertLocalFallbackSession(record: ChristmasSessionRecord): void {
  try {
    const list = [...loadLocalFallbackRanking()];
    const index = list.findIndex((item) => item.id === record.id);
    if (index >= 0) {
      list[index] = record;
    } else {
      list.unshift(record);
    }
    const trimmed = list.slice(0, 100);
    cachedLocalHistory = trimmed;
    localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore
  }
}
