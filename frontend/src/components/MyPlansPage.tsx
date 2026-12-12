import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Pencil,
  Plus,
} from "lucide-react";

import {
  activateWorkoutPlan,
  ApiClientError,
  getWorkoutPlans,
} from "@/api/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { WorkoutLoader } from "@/components/WorkoutLoader";
import type { WorkoutPlan } from "@/types/api";

interface MyPlansPageProps {
  onBack: () => void;
  onOpenCreatePlan: () => void;
  onEditPlan: (plan: WorkoutPlan) => void;
  onPlanActivated: (plan: WorkoutPlan) => void;
}

function formatStartDate(startDate: string | null): string {
  if (!startDate) {
    return "No start date";
  }
  const parsed = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return startDate;
  }
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function MyPlansPage({
  onBack,
  onOpenCreatePlan,
  onEditPlan,
  onPlanActivated,
}: MyPlansPageProps) {
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [activatingId, setActivatingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getWorkoutPlans()
      .then((list) => {
        if (!cancelled) {
          setPlans(list);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load plan history.",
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
  }, []);

  const handleActivate = async (planId: number) => {
    setError(null);
    setActivatingId(planId);
    try {
      const activated = await activateWorkoutPlan(planId);
      setPlans((prev) =>
        prev.map((p) =>
          p.id === activated.id
            ? activated
            : p.status.toUpperCase() === "ACTIVE"
              ? { ...p, status: "INACTIVE" }
              : p,
        ),
      );
      onPlanActivated(activated);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Could not activate workout plan.",
      );
    } finally {
      setActivatingId(null);
    }
  };

  if (loading) {
    return <WorkoutLoader label="Loading your plan history..." />;
  }

  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Button type="button" variant="secondary" size="sm" onClick={onBack}>
            <ArrowLeft className="size-4" />
            Back
          </Button>
          <div>
            <h2 className="text-lg font-bold tracking-tight">My Plans</h2>
            <p className="text-xs text-muted-foreground">
              Plan creation history &amp; active split
            </p>
          </div>
        </div>
        <Button type="button" size="sm" onClick={onOpenCreatePlan}>
          <Plus className="size-3.5" />
          New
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
            <p className="text-sm font-bold">No plans created yet</p>
            <p className="text-xs text-muted-foreground">
              Create your first 7-day workout plan to see it in your history.
            </p>
            <Button type="button" className="mt-1" onClick={onOpenCreatePlan}>
              Create Workout Plan
            </Button>
          </CardContent>
        </Card>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {plans.map((plan) => {
            const isActive = plan.status?.toUpperCase() === "ACTIVE";
            const isActivating = activatingId === plan.id;

            return (
              <li key={plan.id}>
                <Card>
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-bold">
                          {plan.name}
                        </h3>
                        <Badge variant={isActive ? "default" : "secondary"}>
                          {plan.status}
                        </Badge>
                      </div>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="size-3.5" />
                        <span>Start date: {formatStartDate(plan.startDate)}</span>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        type="button"
                        variant="secondary"
                        size="xs"
                        onClick={() => onEditPlan(plan)}
                        aria-label={`Edit ${plan.name}`}
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>

                      {isActive ? (
                        <span className="inline-flex items-center gap-1 px-1 text-xs font-semibold text-primary">
                          <CheckCircle2 className="size-4" />
                          Active
                        </span>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={isActivating}
                          onClick={() => void handleActivate(plan.id)}
                        >
                          {isActivating ? "Setting..." : "Set Active"}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
