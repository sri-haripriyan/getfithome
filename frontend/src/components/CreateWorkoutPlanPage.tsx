import { useCallback, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Dumbbell,
  Moon,
} from "lucide-react";

import {
  ApiClientError,
  createWorkoutPlan,
  deleteWorkoutExercise,
} from "@/api/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { WorkoutLoader } from "@/components/WorkoutLoader";
import { ActivePlanView } from "@/components/workout-plans/ActivePlanView";
import { AddWorkoutExerciseDialog } from "@/components/workout-plans/AddWorkoutExerciseDialog";
import { cn } from "@/lib/utils";
import {
  WEEKDAY_NAMES,
  type DayType,
  type WorkoutDay,
  type WorkoutDayInput,
  type WorkoutExercise,
  type WorkoutPlan,
} from "@/types/api";

function createDefaultWeekdays(): WorkoutDayInput[] {
  return [
    { dayOfWeek: 1, dayType: "TRAINING", notes: "Upper Body / Push", exercises: [] },
    { dayOfWeek: 2, dayType: "TRAINING", notes: "Lower Body", exercises: [] },
    { dayOfWeek: 3, dayType: "TRAINING", notes: "Pull & Core", exercises: [] },
    { dayOfWeek: 4, dayType: "REST", notes: "Active Recovery", exercises: [] },
    { dayOfWeek: 5, dayType: "TRAINING", notes: "Full Body Strength", exercises: [] },
    { dayOfWeek: 6, dayType: "TRAINING", notes: "Conditioning & Mobility", exercises: [] },
    { dayOfWeek: 7, dayType: "REST", notes: "Full Rest", exercises: [] },
  ];
}

function getTodayIsoDate(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

interface CreateWorkoutPlanPageProps {
  initialPlan?: WorkoutPlan | null;
  onPlanSaved: (plan: WorkoutPlan) => void;
  onFinishEditing: () => void;
  onOpenCreateExercise: () => void;
  onCancel: () => void;
}

export function CreateWorkoutPlanPage({
  initialPlan = null,
  onPlanSaved,
  onFinishEditing,
  onOpenCreateExercise,
  onCancel,
}: CreateWorkoutPlanPageProps) {
  const [editingPlan, setEditingPlan] = useState<WorkoutPlan | null>(
    initialPlan,
  );
  const [targetDay, setTargetDay] = useState<WorkoutDay | null>(null);
  const [builderError, setBuilderError] = useState<string | null>(null);

  const [name, setName] = useState("Home 7-Day Split");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState(getTodayIsoDate);
  const [status, setStatus] = useState("ACTIVE");
  const [workoutDays, setWorkoutDays] = useState<WorkoutDayInput[]>(
    createDefaultWeekdays,
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const updateDayType = (dayOfWeek: number, dayType: DayType) => {
    setWorkoutDays((prev) =>
      prev.map((day) =>
        day.dayOfWeek === dayOfWeek ? { ...day, dayType } : day,
      ),
    );
  };

  const updateDayNotes = (dayOfWeek: number, notes: string) => {
    setWorkoutDays((prev) =>
      prev.map((day) =>
        day.dayOfWeek === dayOfWeek ? { ...day, notes } : day,
      ),
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    if (!name.trim()) {
      setFieldErrors({ name: "Workout plan name is required" });
      return;
    }

    setSubmitting(true);
    try {
      const created = await createWorkoutPlan({
        name: name.trim(),
        description: description.trim() || null,
        startDate: startDate || null,
        status: status.trim() || "ACTIVE",
        workoutDays: workoutDays.map((day) => ({
          dayOfWeek: day.dayOfWeek,
          dayType: day.dayType,
          notes: day.notes?.trim() || null,
        })),
      });
      setEditingPlan(created);
      onPlanSaved(created);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
        setFieldErrors(error.fieldErrors);
      } else {
        setErrorMessage("Could not create workout plan. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenAddSheet = useCallback((day: WorkoutDay) => {
    setBuilderError(null);
    setTargetDay(day);
  }, []);

  const handleCloseAddSheet = useCallback(() => {
    setTargetDay(null);
  }, []);

  const handleExerciseAdded = useCallback(
    (dayId: number, added: WorkoutExercise) => {
      setEditingPlan((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          workoutDays: prev.workoutDays.map((day) =>
            day.id === dayId
              ? { ...day, exercises: [...day.exercises, added] }
              : day,
          ),
        };
      });
    },
    [],
  );

  const handleRemoveWorkoutExercise = useCallback(
    async (dayId: number, workoutExerciseId: number) => {
      setBuilderError(null);
      try {
        await deleteWorkoutExercise(dayId, workoutExerciseId);
        setEditingPlan((prev) => {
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
        setBuilderError(
          err instanceof ApiClientError
            ? err.message
            : "Could not remove exercise from workout day.",
        );
      }
    },
    [],
  );

  if (submitting) {
    return <WorkoutLoader label="Building your 7-day workout plan..." />;
  }

  // Once plan is created (or opened for editing), show the 7-day workout builder
  if (editingPlan) {
    return (
      <section className="flex flex-col gap-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold tracking-tight">
              Configure Workout Plan
            </h2>
            <p className="text-xs text-muted-foreground">
              Add exercises to each training day in your 7-day split.
            </p>
          </div>
          <Button type="button" size="sm" onClick={onFinishEditing}>
            <CheckCircle2 className="size-3.5" />
            Done
          </Button>
        </div>

        {builderError && (
          <Alert variant="destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <AlertDescription>{builderError}</AlertDescription>
          </Alert>
        )}

        <ActivePlanView
          plan={editingPlan}
          onAddExercise={handleOpenAddSheet}
          onRemoveExercise={handleRemoveWorkoutExercise}
        />

        <AddWorkoutExerciseDialog
          targetDay={targetDay}
          onClose={handleCloseAddSheet}
          onExerciseAdded={handleExerciseAdded}
          onOpenCreateExercise={onOpenCreateExercise}
        />
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">
            Create Workout Plan
          </h2>
          <p className="text-xs text-muted-foreground">
            Pre-filled 7 weekdays ready to customize. Add exercises next.
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
          <ArrowLeft className="size-3.5" />
          Back
        </Button>
      </div>

      {errorMessage && (
        <Alert variant="destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      <form
        className="flex flex-col gap-3.5"
        onSubmit={(e) => void handleSubmit(e)}
      >
        <Card>
          <CardContent className="flex flex-col gap-3.5 p-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="plan-name">
                Plan Name <span className="text-primary">*</span>
              </Label>
              <Input
                id="plan-name"
                type="text"
                value={name}
                maxLength={100}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Home Strength Split"
                required
              />
              {fieldErrors.name && (
                <span className="text-xs text-red-400">{fieldErrors.name}</span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="plan-description">Description</Label>
              <Input
                id="plan-description"
                type="text"
                value={description}
                maxLength={255}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. 5 training days, 2 recovery days"
              />
              {fieldErrors.description && (
                <span className="text-xs text-red-400">
                  {fieldErrors.description}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="plan-start-date">Start Date</Label>
                <Input
                  id="plan-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="plan-status">Status</Label>
                <select
                  id="plan-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="flex min-h-11 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="PAUSED">PAUSED</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mt-1 flex items-center justify-between">
          <h3 className="text-base font-semibold">7-Day Weekly Schedule</h3>
          <Badge variant="secondary">Exercises: empty ([])</Badge>
        </div>

        <div className="flex flex-col gap-2.5">
          {workoutDays.map((day) => (
            <Card key={day.dayOfWeek}>
              <CardContent className="flex flex-col gap-2.5 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-secondary px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
                      D{day.dayOfWeek}
                    </span>
                    <strong className="text-sm font-semibold">
                      {WEEKDAY_NAMES[day.dayOfWeek]}
                    </strong>
                  </div>

                  <div
                    className="inline-flex rounded-xl border border-border bg-background p-0.5"
                    role="group"
                    aria-label={`${WEEKDAY_NAMES[day.dayOfWeek]} day type`}
                  >
                    <button
                      type="button"
                      onClick={() => updateDayType(day.dayOfWeek, "TRAINING")}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors",
                        day.dayType === "TRAINING"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Dumbbell className="size-3" />
                      TRAINING
                    </button>
                    <button
                      type="button"
                      onClick={() => updateDayType(day.dayOfWeek, "REST")}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors",
                        day.dayType === "REST"
                          ? "bg-secondary text-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Moon className="size-3" />
                      REST
                    </button>
                  </div>
                </div>

                <Input
                  type="text"
                  value={day.notes ?? ""}
                  maxLength={255}
                  onChange={(e) => updateDayNotes(day.dayOfWeek, e.target.value)}
                  placeholder="Day focus or notes (optional)"
                  aria-label={`${WEEKDAY_NAMES[day.dayOfWeek]} notes`}
                  className="min-h-9 py-1.5 text-xs"
                />

                <p className="text-[11px] text-muted-foreground">
                  Exercises list: empty ({day.exercises.length}) — add exercises
                  next
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Button type="submit" className="w-full">
          Create Plan &amp; Add Exercises
        </Button>
      </form>
    </section>
  );
}
