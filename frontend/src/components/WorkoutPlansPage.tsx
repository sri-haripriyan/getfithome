import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  Dumbbell,
  Moon,
  Plus,
  Trash2,
} from "lucide-react";

import {
  addWorkoutExercise,
  ApiClientError,
  deleteWorkoutExercise,
  getExercises,
  getWorkoutPlanById,
  getWorkoutPlans,
} from "@/api/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
  type WorkoutPlan,
} from "@/types/api";
import { ExerciseSearchBar } from "./ExerciseSearchBar";
import { WorkoutLoader } from "./WorkoutLoader";

interface WorkoutPlansPageProps {
  selectedPlanId: number | null;
  onSelectPlanId: (planId: number | null) => void;
  onOpenCreatePlan: () => void;
  onOpenCreateExercise: () => void;
}

export function WorkoutPlansPage({
  selectedPlanId,
  onSelectPlanId,
  onOpenCreatePlan,
  onOpenCreateExercise,
}: WorkoutPlansPageProps) {
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [activePlan, setActivePlan] = useState<WorkoutPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [targetDay, setTargetDay] = useState<WorkoutDay | null>(null);
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerMuscleGroup, setPickerMuscleGroup] = useState("");
  const [pickerExercises, setPickerExercises] = useState<Exercise[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(
    null,
  );
  const [position, setPosition] = useState("1");
  const [targetSets, setTargetSets] = useState("3");
  const [targetReps, setTargetReps] = useState("10");
  const [restSeconds, setRestSeconds] = useState("60");
  const [savingExercise, setSavingExercise] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const [pickerFieldErrors, setPickerFieldErrors] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    let cancelled = false;

    async function fetchPlansAndInitialDetail() {
      const list = await getWorkoutPlans();
      if (cancelled) return;
      setPlans(list);

      if (list.length === 0) {
        setActivePlan(null);
        return;
      }

      const planToLoad =
        list.find((p) => p.id === selectedPlanId)?.id ?? list[0].id;
      const detailed = await getWorkoutPlanById(planToLoad);
      if (cancelled) return;
      setActivePlan(detailed);
      onSelectPlanId(detailed.id);
    }

    fetchPlansAndInitialDetail()
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load workout plans.",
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
  }, [selectedPlanId, onSelectPlanId]);

  useEffect(() => {
    if (!targetDay) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setPickerLoading(true);
      getExercises({
        search: pickerSearch,
        muscleGroup: pickerMuscleGroup,
      })
        .then((items) => {
          if (!cancelled) {
            setPickerExercises(items);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setPickerError(
              err instanceof ApiClientError
                ? err.message
                : "Failed to search exercises.",
            );
          }
        })
        .finally(() => {
          if (!cancelled) {
            setPickerLoading(false);
          }
        });
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [targetDay, pickerSearch, pickerMuscleGroup]);

  const handleSelectPlan = async (planId: number) => {
    onSelectPlanId(planId);
    setLoading(true);
    setError(null);
    try {
      const detailed = await getWorkoutPlanById(planId);
      setActivePlan(detailed);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to load plan details.",
      );
    } finally {
      setLoading(false);
    }
  };

  const openAddExerciseSheet = (day: WorkoutDay) => {
    setTargetDay(day);
    setSelectedExercise(null);
    setPickerSearch("");
    setPickerMuscleGroup("");
    setPosition(String(day.exercises.length + 1));
    setTargetSets("3");
    setTargetReps("10");
    setRestSeconds("60");
    setPickerError(null);
    setPickerFieldErrors({});
  };

  const handleAddExerciseSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!targetDay || !activePlan) return;

    setPickerError(null);
    setPickerFieldErrors({});

    if (!selectedExercise) {
      setPickerError("Select an exercise from the search results first.");
      return;
    }

    setSavingExercise(true);
    try {
      const added = await addWorkoutExercise(targetDay.id, {
        exerciseId: selectedExercise.id,
        position: position.trim(),
        targetSets: Number(targetSets),
        targetReps: Number(targetReps),
        restSeconds: restSeconds.trim() === "" ? null : Number(restSeconds),
      });

      setActivePlan((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          workoutDays: prev.workoutDays.map((day) =>
            day.id === targetDay.id
              ? { ...day, exercises: [...day.exercises, added] }
              : day,
          ),
        };
      });
      setTargetDay(null);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setPickerError(err.message);
        setPickerFieldErrors(err.fieldErrors);
      } else {
        setPickerError("Could not add exercise to workout day.");
      }
    } finally {
      setSavingExercise(false);
    }
  };

  const handleRemoveWorkoutExercise = async (
    dayId: number,
    workoutExerciseId: number,
  ) => {
    setError(null);
    try {
      await deleteWorkoutExercise(dayId, workoutExerciseId);
      setActivePlan((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          workoutDays: prev.workoutDays.map((day) =>
            day.id === dayId
              ? {
                  ...day,
                  exercises: day.exercises.filter(
                    (item) => item.id !== workoutExerciseId,
                  ),
                }
              : day,
          ),
        };
      });
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Could not remove exercise from workout day.",
      );
    }
  };

  if (loading) {
    return <WorkoutLoader label="Loading your 7-day workout plans..." />;
  }

  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Workout Plans</h2>
          <p className="text-xs text-muted-foreground">
            Select a plan and add exercises to your training days.
          </p>
        </div>
        <Button type="button" size="sm" onClick={onOpenCreatePlan}>
          <Plus className="size-3.5" />
          Plan
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {plans.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2.5 p-7 text-center">
            <div className="grid size-11 place-items-center rounded-full bg-secondary text-muted-foreground">
              <Calendar className="size-5" />
            </div>
            <p className="text-sm font-bold">No workout plans yet</p>
            <p className="text-xs text-muted-foreground">
              Start with a 7-weekday template and add exercises to each training
              day.
            </p>
            <Button
              type="button"
              className="mt-1 w-full"
              onClick={onOpenCreatePlan}
            >
              Create 7-Day Workout Plan
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {plans.length > 1 && (
            <div
              className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              role="tablist"
              aria-label="Your plans"
            >
              {plans.map((plan) => {
                const selected = activePlan?.id === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => void handleSelectPlan(plan.id)}
                    className={cn(
                      "min-h-8 shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                      selected
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {plan.name}
                  </button>
                );
              })}
            </div>
          )}

          {activePlan && (
            <div className="flex flex-col gap-3.5">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold">{activePlan.name}</h3>
                      {activePlan.description && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {activePlan.description}
                        </p>
                      )}
                    </div>
                    <Badge>{activePlan.status}</Badge>
                  </div>
                  {activePlan.startDate && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Starts {activePlan.startDate}
                    </p>
                  )}
                </CardContent>
              </Card>

              <div className="flex flex-col gap-2.5">
                {activePlan.workoutDays.map((day) => (
                  <Card key={day.id}>
                    <CardContent className="flex flex-col gap-2.5 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
                              D{day.dayOfWeek}
                            </span>
                            <strong className="text-sm font-semibold">
                              {WEEKDAY_NAMES[day.dayOfWeek]}
                            </strong>
                            <Badge
                              variant={
                                day.dayType === "TRAINING"
                                  ? "default"
                                  : "secondary"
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
                            <p className="mt-1 text-xs text-muted-foreground">
                              {day.notes}
                            </p>
                          )}
                        </div>

                        {day.dayType === "TRAINING" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => openAddExerciseSheet(day)}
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
                          No exercises added yet. Tap &ldquo;Add&rdquo; to pick
                          from your library.
                        </p>
                      ) : (
                        <ul className="flex flex-col gap-2">
                          {day.exercises.map((item) => (
                            <li
                              key={item.id}
                              className="flex items-center gap-2.5 rounded-xl border border-border bg-background px-3 py-2.5"
                            >
                              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary/15 px-1.5 text-xs font-bold text-primary">
                                {item.position}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold">
                                  {item.exerciseName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {item.targetSets} sets × {item.targetReps}{" "}
                                  reps
                                  {item.restSeconds !== null
                                    ? ` • ${item.restSeconds}s rest`
                                    : ""}
                                </p>
                              </div>
                              <Button
                                type="button"
                                variant="destructive"
                                size="xs"
                                onClick={() =>
                                  void handleRemoveWorkoutExercise(
                                    day.id,
                                    item.id,
                                  )
                                }
                                aria-label={`Remove ${item.exerciseName}`}
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <Dialog
        open={Boolean(targetDay)}
        onOpenChange={(open) => {
          if (!open) setTargetDay(null);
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

              {pickerError && (
                <Alert variant="destructive">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <AlertDescription>{pickerError}</AlertDescription>
                </Alert>
              )}

              <ExerciseSearchBar
                search={pickerSearch}
                onSearchChange={setPickerSearch}
                selectedMuscleGroup={pickerMuscleGroup}
                onMuscleGroupChange={setPickerMuscleGroup}
                placeholder="Search exercise name or muscle..."
              />

              <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto pr-0.5">
                {pickerLoading ? (
                  <WorkoutLoader compact label="Finding exercises..." />
                ) : pickerExercises.length === 0 ? (
                  <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border p-4 text-center">
                    <p className="text-xs text-muted-foreground">
                      No matching exercises found.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => {
                        setTargetDay(null);
                        onOpenCreateExercise();
                      }}
                    >
                      <Plus className="size-3.5" />
                      Create New Exercise
                    </Button>
                  </div>
                ) : (
                  pickerExercises.map((ex) => {
                    const chosen = selectedExercise?.id === ex.id;
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => setSelectedExercise(ex)}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors",
                          chosen
                            ? "border-primary bg-primary/15"
                            : "border-border bg-background hover:bg-secondary/60",
                        )}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {ex.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {[ex.muscleGroup, ex.equipment]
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
                onSubmit={(e) => void handleAddExerciseSubmit(e)}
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
                    {pickerFieldErrors.position && (
                      <span className="text-xs text-red-400">
                        {pickerFieldErrors.position}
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
                    {pickerFieldErrors.restSeconds && (
                      <span className="text-xs text-red-400">
                        {pickerFieldErrors.restSeconds}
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
                    {pickerFieldErrors.targetSets && (
                      <span className="text-xs text-red-400">
                        {pickerFieldErrors.targetSets}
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
                    {pickerFieldErrors.targetReps && (
                      <span className="text-xs text-red-400">
                        {pickerFieldErrors.targetReps}
                      </span>
                    )}
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={savingExercise}
                >
                  {savingExercise ? "Adding..." : "Add to Workout Day"}
                </Button>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
