import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Calendar, Dumbbell, Trophy } from "lucide-react";

import { getWorkoutSessions } from "@/api/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  COMPLETED_WORKOUTS_STORAGE_PREFIX,
  CompletedWorkoutRecordCard,
  type CompletedWorkoutRecord,
} from "@/components/workout-today/CompletedWorkoutsSection";
import {
  mapRemoteSessionToCompletedRecord,
  SYNC_UPDATED_EVENT,
} from "@/lib/offlineSync";

const PAGE_SIZE = 5;

interface WorkoutHistoryDay {
  isoDate: string;
  records: CompletedWorkoutRecord[];
}

function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDayLabel(isoDate: string): string {
  const today = new Date();
  const todayIso = toLocalIsoDate(today);
  if (isoDate === todayIso) {
    return "Today";
  }

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isoDate === toLocalIsoDate(yesterday)) {
    return "Yesterday";
  }

  const [year, month, day] = isoDate.split("-").map(Number);
  if (!year || !month || !day) {
    return isoDate;
  }

  const parsed = new Date(year, month - 1, day);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }

  return parsed.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function loadWorkoutHistoryDays(): WorkoutHistoryDay[] {
  const days: WorkoutHistoryDay[] = [];

  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(COMPLETED_WORKOUTS_STORAGE_PREFIX)) {
        continue;
      }

      const isoDate = key.slice(COMPLETED_WORKOUTS_STORAGE_PREFIX.length);
      if (!isoDate) {
        continue;
      }

      const raw = localStorage.getItem(key);
      if (!raw) {
        continue;
      }

      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed) || parsed.length === 0) {
        continue;
      }

      days.push({
        isoDate,
        records: parsed as CompletedWorkoutRecord[],
      });
    }
  } catch {
    return [];
  }

  return days.sort((a, b) => b.isoDate.localeCompare(a.isoDate));
}

interface WorkoutHistoryPageProps {
  onBack: () => void;
}

export function WorkoutHistoryPage({ onBack }: WorkoutHistoryPageProps) {
  const [localDays, setLocalDays] = useState<WorkoutHistoryDay[]>(() =>
    loadWorkoutHistoryDays(),
  );
  const [remoteDays, setRemoteDays] = useState<WorkoutHistoryDay[]>([]);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    const refreshLocal = () => {
      if (!cancelled) {
        setLocalDays(loadWorkoutHistoryDays());
      }
    };
    window.addEventListener(SYNC_UPDATED_EVENT, refreshLocal);

    if (typeof navigator === "undefined" || navigator.onLine) {
      getWorkoutSessions()
        .then((sessions) => {
          if (cancelled) return;
          const byDate = new Map<string, CompletedWorkoutRecord[]>();
          for (const session of sessions) {
            const list = byDate.get(session.scheduledDate) ?? [];
            list.push(mapRemoteSessionToCompletedRecord(session));
            byDate.set(session.scheduledDate, list);
          }
          const grouped: WorkoutHistoryDay[] = Array.from(byDate.entries())
            .map(([isoDate, records]) => ({ isoDate, records }))
            .sort((a, b) => b.isoDate.localeCompare(a.isoDate));
          setRemoteDays(grouped);
        })
        .catch(() => {
          // Offline or unreachable — use local history
        });
    }

    return () => {
      cancelled = true;
      window.removeEventListener(SYNC_UPDATED_EVENT, refreshLocal);
    };
  }, []);

  const allDays = useMemo(() => {
    const mergedByDate = new Map<string, Map<string, CompletedWorkoutRecord>>();

    for (const day of remoteDays) {
      const map = new Map<string, CompletedWorkoutRecord>();
      for (const rec of day.records) {
        map.set(rec.sessionId, rec);
      }
      mergedByDate.set(day.isoDate, map);
    }

    for (const day of localDays) {
      const map =
        mergedByDate.get(day.isoDate) ??
        new Map<string, CompletedWorkoutRecord>();
      for (const rec of day.records) {
        if (!map.has(rec.sessionId)) {
          map.set(rec.sessionId, rec);
        }
      }
      mergedByDate.set(day.isoDate, map);
    }

    return Array.from(mergedByDate.entries())
      .map(([isoDate, map]) => ({
        isoDate,
        records: Array.from(map.values()).sort((a, b) =>
          b.completedAt.localeCompare(a.completedAt),
        ),
      }))
      .sort((a, b) => b.isoDate.localeCompare(a.isoDate));
  }, [localDays, remoteDays]);

  const visibleDays = useMemo(
    () => allDays.slice(0, visibleCount),
    [allDays, visibleCount],
  );
  const hasMore = visibleCount < allDays.length;

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, allDays.length));
        }
      },
      { rootMargin: "120px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, allDays.length]);

  return (
    <section className="flex flex-col gap-4" aria-label="Workout history">
      <div className="flex items-center gap-2.5">
        <Button type="button" variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="size-4" />
          Back
        </Button>
        <div>
          <h2 className="text-lg font-bold tracking-tight">Workout History</h2>
          <p className="text-xs text-muted-foreground">
            Completed sessions &amp; logged sets by day
          </p>
        </div>
      </div>

      {allDays.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center">
          <Dumbbell className="size-6 text-muted-foreground" />
          <p className="text-sm font-semibold">No workout history yet</p>
          <p className="max-w-[260px] text-xs text-muted-foreground">
            Complete a workout session on the Workout tab and it will appear
            here.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {visibleDays.map((day) => (
            <div key={day.isoDate} className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-1.5 text-sm font-bold tracking-tight">
                  <Calendar className="size-4 text-primary" />
                  {formatDayLabel(day.isoDate)}
                </h3>
                <Badge variant="secondary" className="border-0">
                  <Trophy className="size-3 text-primary" />
                  {day.records.length}{" "}
                  {day.records.length === 1 ? "session" : "sessions"}
                </Badge>
              </div>

              <div className="flex flex-col gap-2.5">
                {day.records.map((record) => (
                  <CompletedWorkoutRecordCard
                    key={record.sessionId}
                    record={record}
                  />
                ))}
              </div>
            </div>
          ))}

          {hasMore && (
            <div ref={sentinelRef} className="flex justify-center py-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-primary hover:bg-primary/10 hover:text-primary"
                onClick={() =>
                  setVisibleCount((prev) =>
                    Math.min(prev + PAGE_SIZE, allDays.length),
                  )
                }
              >
                Load more
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
