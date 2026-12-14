import { memo } from "react";
import { Dumbbell, Moon, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WEEKDAY_NAMES, type WorkoutDay } from "@/types/api";

interface WorkoutDayCardProps {
  day: WorkoutDay;
  onAddExercise: (day: WorkoutDay) => void;
  onRemoveExercise: (dayId: number, workoutExerciseId: number) => void;
}

export const WorkoutDayCard = memo(function WorkoutDayCard({
  day,
  onAddExercise,
  onRemoveExercise,
}: WorkoutDayCardProps) {
  return (
    <div className="flex flex-col gap-2.5 py-3.5 first:pt-0">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-muted-foreground">
              D{day.dayOfWeek}
            </span>
            <strong className="text-sm font-semibold">
              {WEEKDAY_NAMES[day.dayOfWeek]}
            </strong>
            <Badge
              variant={day.dayType === "TRAINING" ? "default" : "secondary"}
              className={
                day.dayType === "REST"
                  ? "border-0 bg-sky-500/15 text-sky-300"
                  : "border-0"
              }
            >
              {day.dayType === "TRAINING" ? (
                <Dumbbell className="size-3" />
              ) : (
                <Moon className="size-3" />
              )}
              {day.dayType}
            </Badge>
          </div>
          {day.notes && (
            <p className="mt-1 text-xs text-muted-foreground">{day.notes}</p>
          )}
        </div>

        {day.dayType === "TRAINING" && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="text-primary hover:bg-primary/10 hover:text-primary"
            onClick={() => onAddExercise(day)}
          >
            <Plus className="size-3.5" />
            Add
          </Button>
        )}
      </div>

      {day.dayType === "REST" ? (
        <p className="text-xs text-muted-foreground">
          Recovery day — no exercises scheduled.
        </p>
      ) : day.exercises.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No exercises added yet. Tap &ldquo;Add&rdquo; to pick from your
          library.
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {day.exercises.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-2.5 rounded-xl bg-white/[0.03] px-3 py-2"
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/15 px-1.5 text-xs font-bold text-primary">
                {item.position}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">
                  {item.exerciseName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {item.targetSets} sets × {item.targetReps} reps
                  {item.restSeconds !== null
                    ? ` • ${item.restSeconds}s rest`
                    : ""}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="xs"
                className="text-muted-foreground hover:bg-red-500/10 hover:text-red-400"
                onClick={() => onRemoveExercise(day.id, item.id)}
                aria-label={`Remove ${item.exerciseName}`}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
