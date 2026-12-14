import { memo, useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Check, Plus } from "lucide-react";

import {
  addWorkoutExercise,
  ApiClientError,
  getExercises,
} from "@/api/client";
import { ExerciseSearchBar } from "@/components/ExerciseSearchBar";
import { WorkoutLoader } from "@/components/WorkoutLoader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  WEEKDAY_NAMES,
  type Exercise,
  type WorkoutDay,
  type WorkoutExercise,
} from "@/types/api";

interface AddWorkoutExerciseDialogProps {
  targetDay: WorkoutDay | null;
  onClose: () => void;
  onExerciseAdded: (dayId: number, added: WorkoutExercise) => void;
  onOpenCreateExercise: () => void;
}

export const AddWorkoutExerciseDialog = memo(
  function AddWorkoutExerciseDialog({
    targetDay,
    onClose,
    onExerciseAdded,
    onOpenCreateExercise,
  }: AddWorkoutExerciseDialogProps) {
    const [search, setSearch] = useState("");
    const [muscleGroup, setMuscleGroup] = useState("");
    const [exercises, setExercises] = useState<Exercise[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(
      null,
    );
    const [position, setPosition] = useState("1");
    const [targetSets, setTargetSets] = useState("3");
    const [targetReps, setTargetReps] = useState("10");
    const [restSeconds, setRestSeconds] = useState("60");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    // Reset form defaults when opening for a specific day
    const [prevDayId, setPrevDayId] = useState<number | null>(null);
    const currentDayId = targetDay?.id ?? null;
    if (currentDayId !== prevDayId) {
      setPrevDayId(currentDayId);
      if (targetDay) {
        setSearch("");
        setMuscleGroup("");
        setSelectedExercise(null);
        setPosition(String(targetDay.exercises.length + 1));
        setTargetSets("3");
        setTargetReps("10");
        setRestSeconds("60");
        setError(null);
        setFieldErrors({});
      }
    }

    useEffect(() => {
      if (!targetDay) return;

      let cancelled = false;
      const timer = window.setTimeout(() => {
        setLoading(true);
        getExercises({
          search,
          muscleGroup,
        })
          .then((items) => {
            if (!cancelled) {
              setExercises(items);
            }
          })
          .catch((err) => {
            if (!cancelled) {
              setError(
                err instanceof ApiClientError
                  ? err.message
                  : "Failed to search exercises.",
              );
            }
          })
          .finally(() => {
            if (!cancelled) {
              setLoading(false);
            }
          });
      }, 200);

      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }, [targetDay, search, muscleGroup]);

    const handleSubmit = async (event: FormEvent) => {
      event.preventDefault();
      if (!targetDay) return;

      setError(null);
      setFieldErrors({});

      if (!selectedExercise) {
        setError("Select an exercise from the search results first.");
        return;
      }

      setSaving(true);
      try {
        const added = await addWorkoutExercise(targetDay.id, {
          exerciseId: selectedExercise.id,
          position: position.trim(),
          targetSets: Number(targetSets),
          targetReps: Number(targetReps),
          restSeconds: restSeconds.trim() === "" ? null : Number(restSeconds),
        });
        onExerciseAdded(targetDay.id, added);
        onClose();
      } catch (err) {
        if (err instanceof ApiClientError) {
          setError(err.message);
          setFieldErrors(err.fieldErrors);
        } else {
          setError("Could not add exercise to workout day.");
        }
      } finally {
        setSaving(false);
      }
    };

    return (
      <Dialog
        open={Boolean(targetDay)}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent>
          {targetDay && (
            <>
              <DialogHeader>
                <DialogTitle>
                  Add to {WEEKDAY_NAMES[targetDay.dayOfWeek]}
                </DialogTitle>
                <DialogDescription>
                  Search by name or muscle group, then set targets.
                </DialogDescription>
              </DialogHeader>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <ExerciseSearchBar
                search={search}
                onSearchChange={setSearch}
                selectedMuscleGroup={muscleGroup}
                onMuscleGroupChange={setMuscleGroup}
                placeholder="Search exercise name or muscle..."
              />

              <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto pr-0.5">
                {loading ? (
                  <WorkoutLoader compact label="Finding exercises..." />
                ) : exercises.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 py-4 text-center">
                    <p className="text-xs text-muted-foreground">
                      No matching exercises found.
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="text-primary hover:bg-primary/10 hover:text-primary"
                      onClick={() => {
                        onClose();
                        onOpenCreateExercise();
                      }}
                    >
                      <Plus className="size-3.5" />
                      Create New Exercise
                    </Button>
                  </div>
                ) : (
                  exercises.map((ex) => {
                    const chosen = selectedExercise?.id === ex.id;
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setSelectedExercise(ex)}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors",
                          chosen
                            ? "bg-primary/15"
                            : "bg-transparent hover:bg-white/[0.04]",
                        )}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {ex.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {[...ex.muscleGroups, ex.equipment]
                              .filter(Boolean)
                              .join(" • ") || "General"}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary">
                          {chosen && <Check className="size-3.5" />}
                          {chosen ? "Selected" : "Select"}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              <form
                className="flex flex-col gap-3 border-t border-border pt-3"
                onSubmit={(e) => void handleSubmit(e)}
              >
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex flex-col gap-1">
                    <Label htmlFor="we-position">Order / Position</Label>
                    <Input
                      id="we-position"
                      type="text"
                      value={position}
                      onChange={(e) => setPosition(e.target.value)}
                      placeholder="1 or A1"
                      className="min-h-10 py-1.5"
                      required
                    />
                    {fieldErrors.position && (
                      <span className="text-xs text-red-400">
                        {fieldErrors.position}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label htmlFor="we-rest">Rest (sec)</Label>
                    <Input
                      id="we-rest"
                      type="number"
                      min={0}
                      value={restSeconds}
                      onChange={(e) => setRestSeconds(e.target.value)}
                      className="min-h-10 py-1.5"
                    />
                    {fieldErrors.restSeconds && (
                      <span className="text-xs text-red-400">
                        {fieldErrors.restSeconds}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex flex-col gap-1">
                    <Label htmlFor="we-sets">Target Sets</Label>
                    <Input
                      id="we-sets"
                      type="number"
                      min={1}
                      value={targetSets}
                      onChange={(e) => setTargetSets(e.target.value)}
                      className="min-h-10 py-1.5"
                      required
                    />
                    {fieldErrors.targetSets && (
                      <span className="text-xs text-red-400">
                        {fieldErrors.targetSets}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1">
                    <Label htmlFor="we-reps">Target Reps</Label>
                    <Input
                      id="we-reps"
                      type="number"
                      min={1}
                      value={targetReps}
                      onChange={(e) => setTargetReps(e.target.value)}
                      className="min-h-10 py-1.5"
                      required
                    />
                    {fieldErrors.targetReps && (
                      <span className="text-xs text-red-400">
                        {fieldErrors.targetReps}
                      </span>
                    )}
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={saving}>
                  {saving ? "Adding..." : "Add to Workout Day"}
                </Button>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    );
  },
);
