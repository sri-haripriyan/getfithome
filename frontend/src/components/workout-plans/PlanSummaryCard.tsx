import { memo } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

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
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold">{name}</h3>
            {description && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          <Badge>{status}</Badge>
        </div>
        {startDate && (
          <p className="mt-2 text-xs text-muted-foreground">
            Starts {startDate}
          </p>
        )}
      </CardContent>
    </Card>
  );
});
