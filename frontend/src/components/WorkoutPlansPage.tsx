import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Dumbbell,
  History,
  Moon,
} from "lucide-react";

import {
  ApiClientError,
  getActiveWorkoutPlan,
  getWorkoutSessions,
} from "@/api/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { WorkoutLoader } from "@/components/WorkoutLoader";
import {
  CompletedWorkoutsSection,
  type CompletedWorkoutRecord,
} from "@/components/workout-today/CompletedWorkoutsSection";
import { TodayExerciseCard } from "@/components/workout-today/TodayExerciseCard";
import {
  WorkoutTimerBar,
  type SessionStatus,
} from "@/components/workout-today/WorkoutTimerBar";
import {
  enqueueSessionForSync,
  getCachedActivePlan,
  mapRemoteSessionToCompletedRecord,
  setCachedActivePlan,
  SYNC_UPDATED_EVENT,
  syncPendingWorkoutSessions,
  toLocalDateTimeString,
} from "@/lib/offlineSync";
import { WEEKDAY_NAMES, type WorkoutPlan } from "@/types/api";

interface WorkoutPlansPageProps {
  refreshSignal: number;
  onOpenCreatePlan: () => void;
  onOpenMyPlans: () => void;
}

function getLocalTodayInfo() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const isoDate = `${year}-${month}-${day}`;
  const jsDay = now.getDay();
  const isoDayOfWeek = jsDay === 0 ? 7 : jsDay;
  const formattedDate = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return { isoDate, isoDayOfWeek, formattedDate };
}

function getStorageKey(isoDate: string): string {
  return `getfithome_completed_workouts_${isoDate}`;
}

function loadCompletedForDate(isoDate: string): CompletedWorkoutRecord[] {
  try {
    const raw = window.localStorage.getItem(getStorageKey(isoDate));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CompletedWorkoutRecord[]) : [];
  } catch {
    return [];
  }
}

function saveCompletedForDate(
  isoDate: string,
  records: CompletedWorkoutRecord[],
) {
  try {
    window.localStorage.setItem(getStorageKey(isoDate), JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

function formatPlanDate(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return dateStr;
  }
  return parsed.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function daysBetweenIsoDates(fromIso: string, toIso: string): number {
  const from = new Date(`${fromIso}T00:00:00`);
  const to = new Date(`${toIso}T00:00:00`);
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}

export function WorkoutPlansPage({
  refreshSignal,
  onOpenCreatePlan,
  onOpenMyPlans,
}: WorkoutPlansPageProps) {
  const today = useMemo(() => getLocalTodayInfo(), []);

  const [activePlan, setActivePlan] = useState<WorkoutPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sessionStatus, setSessionStatus] = useState<SessionStatus>("idle");
  const [completedRepsById, setCompletedRepsById] = useState<
    Record<number, number[]>
  >({});
  const [completedWorkouts, setCompletedWorkouts] = useState<
    CompletedWorkoutRecord[]
  >(() => loadCompletedForDate(today.isoDate));

  const elapsedSecondsRef = useRef(0);

  useEffect(() => {
    let cancelled = false;

    getActiveWorkoutPlan()
      .then((plan) => {
        if (!cancelled) {
          setActivePlan(plan);
          setCachedActivePlan(plan);
          setError(null);
          setSessionStatus("idle");
          setCompletedRepsById({});
          elapsedSecondsRef.current = 0;
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const cached = getCachedActivePlan();
        if (cached && !(err instanceof ApiClientError && err.status === 401)) {
          setActivePlan(cached);
          setError(null);
        } else {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load your active workout plan.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [refreshSignal]);

  useEffect(() => {
    let cancelled = false;

    const refreshFromLocal = () => {
      if (!cancelled) {
        setCompletedWorkouts(loadCompletedForDate(today.isoDate));
      }
    };

    window.addEventListener(SYNC_UPDATED_EVENT, refreshFromLocal);

    if (typeof navigator === "undefined" || navigator.onLine) {
      getWorkoutSessions(today.isoDate)
        .then((remoteSessions) => {
          if (cancelled) return;
          const remoteRecords = remoteSessions.map(
            mapRemoteSessionToCompletedRecord,
          );
          setCompletedWorkouts((prev) => {
            const remoteIds = new Set(remoteRecords.map((r) => r.sessionId));
            const localPending = prev.filter(
              (r) => !remoteIds.has(r.sessionId) && r.syncStatus === "pending",
            );
            const merged = [...localPending, ...remoteRecords].sort((a, b) =>
              b.completedAt.localeCompare(a.completedAt),
            );
            saveCompletedForDate(today.isoDate, merged);
            return merged;
          });
        })
        .catch(() => {
          // Offline or unreachable — keep locally stored sessions
        });
    }

    return () => {
      cancelled = true;
      window.removeEventListener(SYNC_UPDATED_EVENT, refreshFromLocal);
    };
  }, [today.isoDate, refreshSignal]);

  const notStartedYet = Boolean(
    activePlan?.startDate && today.isoDate < activePlan.startDate,
  );

  const todayDay = useMemo(() => {
    if (!activePlan || notStartedYet) return null;
    return (
      activePlan.workoutDays.find((d) => d.dayOfWeek === today.isoDayOfWeek) ??
      null
    );
  }, [activePlan, notStartedYet, today.isoDayOfWeek]);

  const orderedExercises = useMemo(() => {
    if (!todayDay) return [];
    return [...todayDay.exercises].sort((a, b) =>
      a.position.localeCompare(b.position, undefined, {
        numeric: true,
        sensitivity: "base",
      }),
    );
  }, [todayDay]);

  const priorCompletedRepsById = useMemo(() => {
    if (!activePlan) return {} as Record<number, number[]>;
    const map: Record<number, number[]> = {};
    for (let i = completedWorkouts.length - 1; i >= 0; i--) {
      const session = completedWorkouts[i];
      if (session.planId !== activePlan.id) continue;
      for (const ex of session.completedExercises) {
        map[ex.id] = ex.loggedReps;
      }
    }
    return map;
  }, [activePlan, completedWorkouts]);

  const effectiveCompletedRepsById = useMemo(
    () => ({ ...priorCompletedRepsById, ...completedRepsById }),
    [priorCompletedRepsById, completedRepsById],
  );

  const allCompletedInPriorSessions = useMemo(
    () =>
      orderedExercises.length > 0 &&
      orderedExercises.every((ex) =>
        Object.prototype.hasOwnProperty.call(priorCompletedRepsById, ex.id),
      ),
    [orderedExercises, priorCompletedRepsById],
  );

  const firstNotDoneId = useMemo(() => {
    const nextIncompleteToday = orderedExercises.find(
      (ex) =>
        !Object.prototype.hasOwnProperty.call(
          effectiveCompletedRepsById,
          ex.id,
        ),
    );
    if (nextIncompleteToday) {
      return nextIncompleteToday.id;
    }

    // If every exercise was already completed in earlier sessions today,
    // allow a new session to step through exercises for this session.
    const nextInCurrentSession = orderedExercises.find(
      (ex) => !Object.prototype.hasOwnProperty.call(completedRepsById, ex.id),
    );
    return nextInCurrentSession?.id ?? null;
  }, [orderedExercises, effectiveCompletedRepsById, completedRepsById]);

  const completedCount = useMemo(() => {
    const source = allCompletedInPriorSessions
      ? completedRepsById
      : effectiveCompletedRepsById;
    return orderedExercises.filter((ex) =>
      Object.prototype.hasOwnProperty.call(source, ex.id),
    ).length;
  }, [
    allCompletedInPriorSessions,
    completedRepsById,
    effectiveCompletedRepsById,
    orderedExercises,
  ]);

  const recordFinishedSession = useCallback(
    (repsSnapshot: Record<number, number[]>) => {
      if (!activePlan || !todayDay) return;

      const completedExercises = orderedExercises
        .filter((ex) =>
          Object.prototype.hasOwnProperty.call(repsSnapshot, ex.id),
        )
        .map((ex) => ({
          id: ex.id,
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          position: ex.position,
          targetSets: ex.targetSets,
          targetReps: ex.targetReps,
          loggedReps: repsSnapshot[ex.id],
        }));

      const now = new Date();
      const startedAt = new Date(
        now.getTime() - elapsedSecondsRef.current * 1000,
      );
      const clientSessionId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      const newRecord: CompletedWorkoutRecord = {
        sessionId: clientSessionId,
        planId: activePlan.id,
        planName: activePlan.name,
        dayName: WEEKDAY_NAMES[todayDay.dayOfWeek],
        workoutDayId: todayDay.id,
        scheduledDate: today.isoDate,
        completedAt: now.toISOString(),
        durationSeconds: elapsedSecondsRef.current,
        totalPlannedExercises: orderedExercises.length,
        completedExercises,
        syncStatus: "pending",
      };

      setCompletedWorkouts((prev) => {
        const next = [newRecord, ...prev];
        saveCompletedForDate(today.isoDate, next);
        return next;
      });

      enqueueSessionForSync({
        clientSessionId,
        workoutDayId: todayDay.id,
        scheduledDate: today.isoDate,
        startedAt: toLocalDateTimeString(startedAt),
        completedAt: toLocalDateTimeString(now),
        durationSeconds: elapsedSecondsRef.current,
        status: "COMPLETED",
        exercises: completedExercises.map((ex, index) => ({
          workoutExerciseId: ex.id,
          exerciseId: ex.exerciseId,
          position: index + 1,
          status: "COMPLETED",
          sets: ex.loggedReps.map((reps, setIdx) => ({
            setNumber: setIdx + 1,
            actualReps: reps,
          })),
        })),
      });

      void syncPendingWorkoutSessions();
    },
    [activePlan, todayDay, orderedExercises, today.isoDate],
  );

  const handleStart = useCallback(() => {
    setCompletedRepsById({});
    setSessionStatus("running");
  }, []);

  const handlePause = useCallback(() => {
    setSessionStatus("paused");
  }, []);

  const handleResume = useCallback(() => {
    setSessionStatus("running");
  }, []);

  const handleStop = useCallback(() => {
    recordFinishedSession(completedRepsById);
    setSessionStatus("completed");
  }, [recordFinishedSession, completedRepsById]);

  const handleReset = useCallback(() => {
    setCompletedRepsById({});
    setSessionStatus("idle");
  }, []);

  const handleCompleteExercise = useCallback(
    (workoutExerciseId: number, setReps: number[]) => {
      const next = { ...completedRepsById, [workoutExerciseId]: setReps };
      setCompletedRepsById(next);

      const completionTarget = allCompletedInPriorSessions
        ? next
        : { ...priorCompletedRepsById, ...next };
      const allDone = orderedExercises.every((ex) =>
        Object.prototype.hasOwnProperty.call(completionTarget, ex.id),
      );
      if (allDone) {
        recordFinishedSession(next);
        setSessionStatus("completed");
      }
    },
    [
      allCompletedInPriorSessions,
      completedRepsById,
      orderedExercises,
      priorCompletedRepsById,
      recordFinishedSession,
    ],
  );

  if (loading) {
    return <WorkoutLoader label="Loading today's workout..." />;
  }

  return (
    <section className="flex flex-col gap-3.5">
      <div>
        <h2 className="truncate text-xl font-bold tracking-tight">
          {activePlan ? activePlan.name : "Workout"}
        </h2>
        <p className="text-xs text-muted-foreground">{today.formattedDate}</p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!activePlan ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2.5 p-7 text-center">
            <div className="grid size-11 place-items-center rounded-full bg-secondary text-muted-foreground">
              <Calendar className="size-5" />
            </div>
            <p className="text-sm font-bold">No active workout plan</p>
            <p className="text-xs text-muted-foreground">
              Create a new 7-day plan or activate an existing one from My Plans.
            </p>
            <div className="mt-1 flex w-full flex-col gap-2">
              <Button
                type="button"
                className="w-full"
                onClick={onOpenCreatePlan}
              >
                Create 7-Day Workout Plan
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={onOpenMyPlans}
              >
                <History className="size-4" />
                View My Plans
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : notStartedYet && activePlan.startDate ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2.5 p-7 text-center">
            <div className="grid size-12 place-items-center rounded-full bg-primary/15 text-primary">
              <Calendar className="size-6" />
            </div>
            <h3 className="text-base font-bold">
              Starts {formatPlanDate(activePlan.startDate)}
            </h3>
            <p className="text-xs text-muted-foreground">
              Your active plan begins in{" "}
              {daysBetweenIsoDates(today.isoDate, activePlan.startDate)} day(s).
            </p>
          </CardContent>
        </Card>
      ) : !todayDay ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            No schedule found for {WEEKDAY_NAMES[today.isoDayOfWeek]}.
          </CardContent>
        </Card>
      ) : todayDay.dayType === "REST" ? (
        <Card className="border-border bg-gradient-to-b from-secondary/80 to-card">
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <div className="grid size-14 place-items-center rounded-full bg-secondary text-primary">
              <Moon className="size-7" />
            </div>
            <Badge variant="secondary">
              {WEEKDAY_NAMES[todayDay.dayOfWeek]} • REST DAY
            </Badge>
            <h3 className="text-xl font-bold tracking-tight">
              Take rest today
            </h3>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              {todayDay.notes
                ? todayDay.notes
                : "Recovery is where strength is built. Hydrate, stretch lightly, and get good sleep."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3.5">
          {orderedExercises.length > 0 && (
            <WorkoutTimerBar
              status={sessionStatus}
              completedCount={completedCount}
              totalCount={orderedExercises.length}
              elapsedSecondsRef={elapsedSecondsRef}
              onStart={handleStart}
              onPause={handlePause}
              onResume={handleResume}
              onStop={handleStop}
              onReset={handleReset}
            />
          )}

          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2 px-0.5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                  <Dumbbell className="size-3.5" />
                  <span>{WEEKDAY_NAMES[todayDay.dayOfWeek]} • Training</span>
                </div>
                {todayDay.notes && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Focus: {todayDay.notes}
                  </p>
                )}
              </div>
              <span className="text-xs font-medium text-muted-foreground">
                {orderedExercises.length}{" "}
                {orderedExercises.length === 1 ? "move" : "moves"}
              </span>
            </div>

            {orderedExercises.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No exercises added for {WEEKDAY_NAMES[todayDay.dayOfWeek]} yet.
                Open My Plans to edit this plan.
              </p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {orderedExercises.map((item) => (
                  <TodayExerciseCard
                    key={item.id}
                    exercise={item}
                    isActive={
                      sessionStatus === "running" && item.id === firstNotDoneId
                    }
                    completedReps={effectiveCompletedRepsById[item.id]}
                    onComplete={handleCompleteExercise}
                  />
                ))}
              </ul>
            )}
          </div>

          <CompletedWorkoutsSection records={completedWorkouts} />
        </div>
      )}
    </section>
  );
}
