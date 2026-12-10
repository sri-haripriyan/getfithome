import { memo } from "react";

import { cn } from "@/lib/utils";

export interface PlanTabItem {
  id: number;
  name: string;
}

interface PlanTabsProps {
  plans: PlanTabItem[];
  activePlanId: number | null;
  onSelectPlan: (planId: number) => void;
}

export const PlanTabs = memo(function PlanTabs({
  plans,
  activePlanId,
  onSelectPlan,
}: PlanTabsProps) {
  if (plans.length <= 1) {
    return null;
  }

  return (
    <div
      className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      role="tablist"
      aria-label="Your plans"
    >
      {plans.map((plan) => {
        const selected = activePlanId === plan.id;
        return (
          <button
            key={plan.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onSelectPlan(plan.id)}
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
  );
});
