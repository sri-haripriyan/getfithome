import { memo } from "react";

interface PlanSummaryCardProps {
  name: string;
  description: string | null;
  status: string;
  startDate: string | null;
}

export const PlanSummaryCard = memo(function PlanSummaryCard({
  name,
  description,
  status,
  startDate,
}: PlanSummaryCardProps) {
  return (
    <div className="border-b border-border/50 pb-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold">{name}</h3>
          {description && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">
          {status}
        </span>
      </div>
      {startDate && (
        <p className="mt-1.5 text-xs text-muted-foreground">
          Starts {startDate}
        </p>
      )}
    </div>
  );
});
