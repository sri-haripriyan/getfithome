import { memo, useState, type FormEvent } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Repeat,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { WorkoutExercise } from "@/types/api";

interface TodayExerciseCardProps {
  exercise: WorkoutExercise;
  isActive: boolean;
  completedReps?: number[];
  onComplete: (workoutExerciseId: number, setReps: number[]) => void;
}

export const TodayExerciseCard = memo(function TodayExerciseCard({
  exercise,
  isActive,
  completedReps,
  onComplete,
}: TodayExerciseCardProps) {
  const [showInstructions, setShowInstructions] = useState(false);
  const [repInputs, setRepInputs] = useState<string[]>(() =>
    Array.from({ length: exercise.targetSets }, () => ""),
  );

  // Reset local inputs if the exercise becomes active again after a session reset
  const [wasCompleted, setWasCompleted] = useState(Boolean(completedReps));
  const isCompleted = Boolean(completedReps);
  if (wasCompleted !== isCompleted) {
    setWasCompleted(isCompleted);
    if (!isCompleted) {
      setRepInputs(Array.from({ length: exercise.targetSets }, () => ""));
    }
  }

  const handleSetRepChange = (setIndex: number, value: string) => {
    setRepInputs((prev) => {
      const next = [...prev];
      next[setIndex] = value;
      return next;
    });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsedReps = Array.from({ length: exercise.targetSets }, (_, idx) => {
      const raw = (repInputs[idx] ?? "").trim();
      if (raw === "") return 0;
      const parsed = Number.parseInt(raw, 10);
      return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
    });
    onComplete(exercise.id, parsedReps);
  };

  return (
    <li
      className={cn(
        "flex flex-col gap-3 rounded-xl border p-3.5 transition-colors",
        isCompleted
          ? "border-emerald-500/60 bg-emerald-500/10"
          : isActive
            ? "border-orange-400 bg-orange-500/15 ring-1 ring-orange-400/40"
            : "border-orange-500/45 bg-orange-500/10",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-lg px-1.5 text-xs font-bold",
            isCompleted
              ? "bg-emerald-500 text-slate-950"
              : "bg-orange-500/20 text-orange-300",
          )}
        >
          {isCompleted ? <Check className="size-4" /> : exercise.position}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p
              className={cn(
                "text-sm font-bold leading-snug",
                isCompleted ? "text-emerald-200" : "text-orange-200",
              )}
            >
              {exercise.exerciseName}
            </p>
          </div>

          {(exercise.muscleGroups.length > 0 || exercise.equipment) && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {exercise.muscleGroups.map((group) => (
                <Badge key={group}>{group}</Badge>
              ))}
              {exercise.equipment && (
                <Badge variant="secondary">{exercise.equipment}</Badge>
              )}
            </div>
          )}

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1 font-medium text-foreground">
                <Repeat className="size-3.5 text-primary" />
                {exercise.targetSets} sets × {exercise.targetReps} reps
              </span>
              {exercise.restSeconds !== null && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5 text-primary" />
                  {exercise.restSeconds}s rest
                </span>
              )}
            </div>

            <Button
              type="button"
              variant="secondary"
              size="xs"
              aria-expanded={showInstructions}
              onClick={() => setShowInstructions((prev) => !prev)}
            >
              Instructions
              {showInstructions ? (
                <ChevronUp className="size-3.5" />
              ) : (
                <ChevronDown className="size-3.5" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {showInstructions && (
        <div className="rounded-xl border border-border/70 bg-card/70 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
          {exercise.instructions?.trim() ? (
            <p className="whitespace-pre-wrap">{exercise.instructions}</p>
          ) : (
            <p>No instructions provided for this exercise.</p>
          )}
        </div>
      )}

      {completedReps && (
        <div className="flex flex-wrap gap-1.5 border-t border-border/70 pt-2.5">
          {completedReps.map((reps, idx) => (
            <span
              key={idx}
              className="rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium text-foreground"
            >
              Set {idx + 1}: <strong>{reps}</strong> reps
            </span>
          ))}
        </div>
      )}

      {isActive && (
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 border-t border-border pt-3"
        >
          <p className="text-xs font-semibold text-primary">
            Log reps for each set (leave blank for 0):
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {Array.from({ length: exercise.targetSets }, (_, idx) => (
              <div key={idx} className="flex flex-col gap-1">
                <Label htmlFor={`ex-${exercise.id}-set-${idx + 1}`}>
                  Set {idx + 1} reps
                </Label>
                <Input
                  id={`ex-${exercise.id}-set-${idx + 1}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={repInputs[idx] ?? ""}
                  onChange={(e) => handleSetRepChange(idx, e.target.value)}
                  placeholder="0"
                  className="min-h-10 py-1.5"
                />
              </div>
            ))}
          </div>

          <Button type="submit" size="sm" className="w-full">
            <Check className="size-4" />
            Completed
          </Button>
        </form>
      )}
    </li>
  );
});
