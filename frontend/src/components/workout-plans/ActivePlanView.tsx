import { memo } from "react";

import type { WorkoutDay, WorkoutPlan } from "@/types/api";
import { PlanSummaryCard } from "./PlanSummaryCard";
import { WorkoutDayCard } from "./WorkoutDayCard";

interface ActivePlanViewProps {
  plan: WorkoutPlan;
  onAddExercise: (day: WorkoutDay) => void;
  onRemoveExercise: (dayId: number, workoutExerciseId: number) => void;
}

export const ActivePlanView = memo(function ActivePlanView({
  plan,
  onAddExercise,
  onRemoveExercise,
}: ActivePlanViewProps) {
  return (
    <div className="flex flex-col gap-3.5">
      <PlanSummaryCard
        name={plan.name}
        description={plan.description}
        status={plan.status}
        startDate={plan.startDate}
      />

      <div className="flex flex-col gap-2.5">
        {plan.workoutDays.map((day) => (
          <WorkoutDayCard
            key={day.id}
            day={day}
            onAddExercise={onAddExercise}
            onRemoveExercise={onRemoveExercise}
          />
        ))}
      </div>
    </div>
  );
});
