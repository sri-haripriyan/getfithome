import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, Calendar, Plus } from "lucide-react";

import {
  ApiClientError,
  deleteWorkoutExercise,
  getWorkoutPlans,
} from "@/api/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { WorkoutLoader } from "@/components/WorkoutLoader";
import { ActivePlanView } from "@/components/workout-plans/ActivePlanView";
import { AddWorkoutExerciseDialog } from "@/components/workout-plans/AddWorkoutExerciseDialog";
import {
  PlanTabs,
  type PlanTabItem,
} from "@/components/workout-plans/PlanTabs";
import type { WorkoutDay, WorkoutExercise, WorkoutPlan } from "@/types/api";

interface WorkoutPlansPageProps {
  initialPlanId: number | null;
  onOpenCreatePlan: () => void;
  onOpenCreateExercise: () => void;
}

export function WorkoutPlansPage({
  initialPlanId,
  onOpenCreatePlan,
  onOpenCreateExercise,
}: WorkoutPlansPageProps) {
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [activePlanId, setActivePlanId] = useState<number | null>(initialPlanId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [targetDay, setTargetDay] = useState<WorkoutDay | null>(null);

  useEffect(() => {
    let cancelled = false;

    getWorkoutPlans()
      .then((list) => {
        if (cancelled) return;
        setPlans(list);
        if (list.length === 0) {
          setActivePlanId(null);
          return;
        }
        setActivePlanId((current) => {
          const preferred = initialPlanId ?? current;
          return list.find((p) => p.id === preferred)?.id ?? list[0].id;
        });
      })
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
  }, [initialPlanId]);

  const planTabs: PlanTabItem[] = useMemo(
    () => plans.map((p) => ({ id: p.id, name: p.name })),
    [plans],
  );

  const activePlan = useMemo(
    () => plans.find((p) => p.id === activePlanId) ?? plans[0] ?? null,
    [plans, activePlanId],
  );

  const handleSelectPlan = useCallback((planId: number) => {
    setError(null);
    setActivePlanId(planId);
  }, []);

  const handleOpenAddSheet = useCallback((day: WorkoutDay) => {
    setTargetDay(day);
  }, []);

  const handleCloseAddSheet = useCallback(() => {
    setTargetDay(null);
  }, []);

  const handleExerciseAdded = useCallback(
    (dayId: number, added: WorkoutExercise) => {
      setPlans((prev) =>
        prev.map((plan) => {
          if (plan.id !== activePlan?.id) return plan;
          return {
            ...plan,
            workoutDays: plan.workoutDays.map((day) =>
              day.id === dayId
                ? { ...day, exercises: [...day.exercises, added] }
                : day,
            ),
          };
        }),
      );
    },
    [activePlan?.id],
  );

  const handleRemoveWorkoutExercise = useCallback(
    async (dayId: number, workoutExerciseId: number) => {
      setError(null);
      try {
        await deleteWorkoutExercise(dayId, workoutExerciseId);
        setPlans((prev) =>
          prev.map((plan) => {
            if (!plan.workoutDays.some((d) => d.id === dayId)) return plan;
            return {
              ...plan,
              workoutDays: plan.workoutDays.map((day) =>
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
          }),
        );
      } catch (err) {
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Could not remove exercise from workout day.",
        );
      }
    },
    [],
  );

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
          <PlanTabs
            plans={planTabs}
            activePlanId={activePlan?.id ?? null}
            onSelectPlan={handleSelectPlan}
          />

          {activePlan && (
            <ActivePlanView
              plan={activePlan}
              onAddExercise={handleOpenAddSheet}
              onRemoveExercise={handleRemoveWorkoutExercise}
            />
          )}
        </>
      )}

      <AddWorkoutExerciseDialog
        targetDay={targetDay}
        onClose={handleCloseAddSheet}
        onExerciseAdded={handleExerciseAdded}
        onOpenCreateExercise={onOpenCreateExercise}
      />
    </section>
  );
}
