import { memo } from "react";
import { CheckCircle2, Clock, Trophy } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export interface CompletedExerciseLog {
  id: number;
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
  completedAt: string;
  durationSeconds: number;
  totalPlannedExercises: number;
  completedExercises: CompletedExerciseLog[];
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
            <Card key={record.sessionId} className="border-primary/25">
              <CardContent className="flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">
                      {record.dayName} • {record.planName}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Finished at {formatCompletedTime(record.completedAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Badge>
                      <Clock className="size-3" />
                      {formatDuration(record.durationSeconds)}
                    </Badge>
                  </div>
                </div>

                {record.completedExercises.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                    Timer stopped with 0 of {record.totalPlannedExercises}{" "}
                    exercises completed.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {record.completedExercises.map((ex) => (
                      <li
                        key={ex.id}
                        className="flex flex-col gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3"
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
                        <div className="flex flex-wrap gap-1.5">
                          {ex.loggedReps.map((reps, idx) => (
                            <span
                              key={idx}
                              className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-medium text-foreground"
                            >
                              Set {idx + 1}: <strong>{reps}</strong> reps
                            </span>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    );
  },
);
