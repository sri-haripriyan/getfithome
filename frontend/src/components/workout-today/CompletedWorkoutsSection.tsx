import { memo } from "react";
import { CheckCircle2, Clock, CloudCheck, Trophy } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export function CloudXIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      <path d="m10.5 11.5 3 3" />
      <path d="m13.5 11.5-3 3" />
    </svg>
  );
}

export const COMPLETED_WORKOUTS_STORAGE_PREFIX =
  "getfithome_completed_workouts_";

export interface CompletedExerciseLog {
  id: number;
  exerciseId?: number;
  exerciseName: string;
  position: string;
  targetSets: number;
  targetReps: number;
  loggedReps: number[];
}

export interface CompletedWorkoutRecord {
  sessionId: string;
  planId: number;
  planName: string;
  dayName: string;
  workoutDayId?: number;
  scheduledDate?: string;
  completedAt: string;
  durationSeconds: number;
  totalPlannedExercises: number;
  completedExercises: CompletedExerciseLog[];
  syncStatus?: "pending" | "synced";
}

function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");

  return hrs > 0
    ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}`
    : `${pad(mins)}:${pad(secs)}`;
}

function formatCompletedTime(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return isoString;
  }
  return parsed.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

export const CompletedWorkoutRecordCard = memo(
  function CompletedWorkoutRecordCard({
    record,
  }: {
    record: CompletedWorkoutRecord;
  }) {
    return (
      <Card className="border-border/50 bg-card/60 shadow-none">
        <CardContent className="flex flex-col gap-3 p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{record.dayName}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                <span>Finished at {formatCompletedTime(record.completedAt)}</span>
                {record.syncStatus === "synced" && (
                  <span
                    className="inline-flex items-center text-emerald-400"
                    title="Synced"
                    aria-label="Synced"
                  >
                    <CloudCheck className="size-3.5" />
                  </span>
                )}
                {record.syncStatus === "pending" && (
                  <span
                    className="inline-flex items-center text-amber-300"
                    title="Not synced"
                    aria-label="Not synced"
                  >
                    <CloudXIcon className="size-3.5" />
                  </span>
                )}
              </p>
            </div>
            <Badge className="shrink-0 border-0">
              <Clock className="size-3" />
              {formatDuration(record.durationSeconds)}
            </Badge>
          </div>

          {record.completedExercises.length === 0 ? (
            <p className="py-1 text-xs text-muted-foreground">
              Timer stopped with 0 of {record.totalPlannedExercises} exercises
              completed.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {record.completedExercises.map((ex) => (
                <li
                  key={ex.id}
                  className="flex flex-col gap-1 rounded-lg bg-emerald-500/[0.07] px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                      <CheckCircle2 className="size-3.5 shrink-0 text-emerald-400" />
                      {ex.exerciseName}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Target {ex.targetSets}×{ex.targetReps}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 pl-5 text-[11px] text-emerald-200/80">
                    {ex.loggedReps.map((reps, idx) => (
                      <span key={idx}>
                        Set {idx + 1}:{" "}
                        <strong className="font-semibold">{reps}</strong> reps
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    );
  },
);

interface CompletedWorkoutsSectionProps {
  records: CompletedWorkoutRecord[];
}

export const CompletedWorkoutsSection = memo(
  function CompletedWorkoutsSection({
    records,
  }: CompletedWorkoutsSectionProps) {
    if (records.length === 0) {
      return null;
    }

    return (
      <section className="flex flex-col gap-2.5" aria-label="Completed workouts">
        <div className="flex items-center justify-between">
          <h3 className="inline-flex items-center gap-1.5 text-sm font-bold tracking-tight">
            <Trophy className="size-4 text-primary" />
            Completed Workouts
          </h3>
          <Badge variant="secondary">
            {records.length} {records.length === 1 ? "session" : "sessions"}
          </Badge>
        </div>

        <div className="flex flex-col gap-2.5">
          {records.map((record) => (
            <CompletedWorkoutRecordCard
              key={record.sessionId}
              record={record}
            />
          ))}
        </div>
      </section>
    );
  },
);
