import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, Calendar, Pencil, Plus } from "lucide-react";

import {
  activateWorkoutPlan,
  ApiClientError,
  deactivateWorkoutPlan,
  getWorkoutPlans,
} from "@/api/client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { WorkoutLoader } from "@/components/WorkoutLoader";
import type { WorkoutPlan } from "@/types/api";

interface MyPlansPageProps {
  onBack: () => void;
  onOpenCreatePlan: () => void;
  onEditPlan: (plan: WorkoutPlan) => void;
  onPlanActivated: (plan: WorkoutPlan) => void;
  onPlanDeactivated: (plan: WorkoutPlan) => void;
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
  onPlanDeactivated,
}: MyPlansPageProps) {
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [activatingId, setActivatingId] = useState<number | null>(null);
  const [deactivatingId, setDeactivatingId] = useState<number | null>(null);
  const [planToInactivate, setPlanToInactivate] = useState<WorkoutPlan | null>(
    null,
  );
  const [planToActivate, setPlanToActivate] = useState<WorkoutPlan | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const currentActivePlan =
    plans.find((p) => p.status?.toUpperCase() === "ACTIVE") ?? null;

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

  const handleRequestActivate = (plan: WorkoutPlan) => {
    if (currentActivePlan && currentActivePlan.id !== plan.id) {
      setPlanToActivate(plan);
      return;
    }
    void handleActivate(plan.id);
  };

  const handleConfirmActivate = async () => {
    if (!planToActivate) return;
    const targetId = planToActivate.id;
    setPlanToActivate(null);
    await handleActivate(targetId);
  };

  const handleConfirmInactivate = async () => {
    if (!planToInactivate) return;
    setError(null);
    setDeactivatingId(planToInactivate.id);
    try {
      const deactivated = await deactivateWorkoutPlan(planToInactivate.id);
      setPlans((prev) =>
        prev.map((p) => (p.id === deactivated.id ? deactivated : p)),
      );
      setPlanToInactivate(null);
      onPlanDeactivated(deactivated);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Could not inactivate workout plan.",
      );
      setPlanToInactivate(null);
    } finally {
      setDeactivatingId(null);
    }
  };

  if (loading) {
    return <WorkoutLoader label="Loading your plan history..." />;
  }

  return (
    <section className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Button type="button" variant="ghost" size="sm" onClick={onBack}>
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
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-primary hover:bg-primary/10 hover:text-primary"
          onClick={onOpenCreatePlan}
        >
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
        <div className="flex flex-col items-center gap-2.5 py-10 text-center">
          <Calendar className="size-6 text-muted-foreground" />
          <p className="text-sm font-bold">No plans created yet</p>
          <p className="text-xs text-muted-foreground">
            Create your first 7-day workout plan to see it in your history.
          </p>
          <Button
            type="button"
            variant="ghost"
            className="mt-1 text-primary hover:bg-primary/10 hover:text-primary"
            onClick={onOpenCreatePlan}
          >
            Create Workout Plan
          </Button>
        </div>
      ) : (
        <ul className="divide-y divide-border/50">
          {plans.map((plan) => {
            const isActive = plan.status?.toUpperCase() === "ACTIVE";
            const isActivating = activatingId === plan.id;

            return (
              <li
                key={plan.id}
                className="flex items-center justify-between gap-3 py-3.5 first:pt-1"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-sm font-bold">{plan.name}</h3>
                    <span
                      className={
                        isActive
                          ? "text-[11px] font-semibold uppercase tracking-wide text-primary"
                          : "text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
                      }
                    >
                      {plan.status}
                    </span>
                  </div>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="size-3.5" />
                    <span>Start date: {formatStartDate(plan.startDate)}</span>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => onEditPlan(plan)}
                    aria-label={`Edit ${plan.name}`}
                  >
                    <Pencil className="size-3.5" />
                    Edit
                  </Button>

                  {isActive ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="text-red-400/80 hover:bg-red-500/10 hover:text-red-300"
                      disabled={deactivatingId === plan.id}
                      onClick={() => setPlanToInactivate(plan)}
                    >
                      {deactivatingId === plan.id
                        ? "Updating..."
                        : "Deactivate"}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="text-primary hover:bg-primary/10 hover:text-primary"
                      disabled={isActivating}
                      onClick={() => handleRequestActivate(plan)}
                    >
                      {isActivating ? "Setting..." : "Set Active"}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog
        open={Boolean(planToActivate)}
        onOpenChange={(open) => {
          if (!open && activatingId === null) {
            setPlanToActivate(null);
          }
        }}
      >
        <DialogContent className="sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle>Activate Workout Plan</DialogTitle>
            <DialogDescription className="text-sm text-foreground/90">
              Activating this plan will deactivate the current active plan (
              {currentActivePlan?.name}). Do you want to activate &ldquo;
              {planToActivate?.name}&rdquo;?
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={activatingId !== null}
              onClick={() => setPlanToActivate(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={activatingId !== null}
              onClick={() => void handleConfirmActivate()}
            >
              {activatingId !== null ? "Activating..." : "Activate"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(planToInactivate)}
        onOpenChange={(open) => {
          if (!open && deactivatingId === null) {
            setPlanToInactivate(null);
          }
        }}
      >
        <DialogContent className="sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle>Inactivate Workout Plan</DialogTitle>
            <DialogDescription className="text-sm text-foreground/90">
              Are you sure you want to mark &ldquo;{planToInactivate?.name}
              &rdquo; as inactive? Your Workout page will have no active plan
              until you activate another one.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={deactivatingId !== null}
              onClick={() => setPlanToInactivate(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deactivatingId !== null}
              onClick={() => void handleConfirmInactivate()}
            >
              {deactivatingId !== null ? "Inactivating..." : "Inactivate"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
