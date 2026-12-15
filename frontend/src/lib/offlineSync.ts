import { syncWorkoutSessions } from "@/api/client";
import type { CompletedWorkoutRecord } from "@/components/workout-today/CompletedWorkoutsSection";
import type {
  AuthenticatedUser,
  CreateWorkoutSessionPayload,
  WorkoutPlan,
  WorkoutSessionResponse,
} from "@/types/api";

const CACHED_USER_KEY = "getfithome_cached_user";
const CACHED_ACTIVE_PLAN_KEY = "getfithome_cached_active_plan";
const PENDING_SYNC_QUEUE_KEY = "getfithome_pending_session_sync";
const COMPLETED_STORAGE_PREFIX = "getfithome_completed_workouts_";
export const SYNC_UPDATED_EVENT = "getfithome-sync-updated";

let syncInFlight: Promise<{ syncedIds: string[]; failed: boolean }> | null =
  null;

function emitSyncUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SYNC_UPDATED_EVENT));
  }
}

export function getCachedUser(): AuthenticatedUser | null {
  try {
    const raw = window.localStorage.getItem(CACHED_USER_KEY);
    return raw ? (JSON.parse(raw) as AuthenticatedUser) : null;
  } catch {
    return null;
  }
}

export function setCachedUser(user: AuthenticatedUser | null) {
  try {
    if (!user) {
      window.localStorage.removeItem(CACHED_USER_KEY);
      return;
    }
    window.localStorage.setItem(CACHED_USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCachedActivePlan(): WorkoutPlan | null {
  try {
    const raw = window.localStorage.getItem(CACHED_ACTIVE_PLAN_KEY);
    return raw ? (JSON.parse(raw) as WorkoutPlan) : null;
  } catch {
    return null;
  }
}

export function setCachedActivePlan(plan: WorkoutPlan | null) {
  try {
    if (!plan) {
      window.localStorage.removeItem(CACHED_ACTIVE_PLAN_KEY);
      return;
    }
    window.localStorage.setItem(CACHED_ACTIVE_PLAN_KEY, JSON.stringify(plan));
  } catch {
    // Ignore storage quota errors
  }
}

export function getPendingSessionQueue(): CreateWorkoutSessionPayload[] {
  try {
    const raw = window.localStorage.getItem(PENDING_SYNC_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? (parsed as CreateWorkoutSessionPayload[])
      : [];
  } catch {
    return [];
  }
}

function savePendingSessionQueue(queue: CreateWorkoutSessionPayload[]) {
  try {
    window.localStorage.setItem(PENDING_SYNC_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage quota errors
  }
}

export function enqueueSessionForSync(payload: CreateWorkoutSessionPayload) {
  const queue = getPendingSessionQueue();
  if (queue.some((item) => item.clientSessionId === payload.clientSessionId)) {
    return;
  }
  savePendingSessionQueue([...queue, payload]);
  emitSyncUpdated();
}

function markLocalRecordsSynced(syncedClientIds: Set<string>) {
  if (syncedClientIds.size === 0) return;

  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(COMPLETED_STORAGE_PREFIX)) {
        continue;
      }
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const records = JSON.parse(raw) as CompletedWorkoutRecord[];
      if (!Array.isArray(records)) continue;

      let changed = false;
      const updated = records.map((record) => {
        if (
          syncedClientIds.has(record.sessionId) &&
          record.syncStatus !== "synced"
        ) {
          changed = true;
          return { ...record, syncStatus: "synced" as const };
        }
        return record;
      });

      if (changed) {
        window.localStorage.setItem(key, JSON.stringify(updated));
      }
    }
  } catch {
    // Ignore storage parse errors
  }
}

export async function syncPendingWorkoutSessions(): Promise<{
  syncedIds: string[];
  failed: boolean;
}> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { syncedIds: [], failed: false };
  }

  if (syncInFlight) {
    return syncInFlight;
  }

  const queue = getPendingSessionQueue();
  if (queue.length === 0) {
    return { syncedIds: [], failed: false };
  }

  syncInFlight = (async () => {
    try {
      const synced = await syncWorkoutSessions(queue);
      const syncedIds = synced
        .map((item) => item.clientSessionId)
        .filter((id): id is string => Boolean(id));
      const syncedSet = new Set(syncedIds);
      const remaining = getPendingSessionQueue().filter(
        (item) => !syncedSet.has(item.clientSessionId),
      );
      savePendingSessionQueue(remaining);
      markLocalRecordsSynced(syncedSet);
      emitSyncUpdated();
      return { syncedIds, failed: false };
    } catch {
      return { syncedIds: [], failed: true };
    } finally {
      syncInFlight = null;
    }
  })();

  return syncInFlight;
}

export function toLocalDateTimeString(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function mapRemoteSessionToCompletedRecord(
  session: WorkoutSessionResponse,
): CompletedWorkoutRecord {
  const completedExercises = session.exercises.map((ex) => ({
    id: ex.workoutExerciseId ?? ex.exerciseId,
    exerciseId: ex.exerciseId,
    exerciseName: ex.exerciseName,
    position: String(ex.position),
    targetSets: ex.targetSets ?? ex.sets.length,
    targetReps: ex.targetReps ?? 0,
    loggedReps: ex.sets.map((s) => s.actualReps),
  }));

  return {
    sessionId: session.clientSessionId ?? `db-${session.id}`,
    planId: session.planId,
    planName: session.planName,
    dayName: session.dayName,
    workoutDayId: session.workoutDayId,
    scheduledDate: session.scheduledDate,
    completedAt: session.completedAt ?? `${session.scheduledDate}T00:00:00`,
    durationSeconds: session.durationSeconds,
    totalPlannedExercises: Math.max(completedExercises.length, 1),
    completedExercises,
    syncStatus: "synced",
  };
}
