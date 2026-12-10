package io.github.getfithome.dto.workout;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

import io.github.getfithome.entity.WorkoutDay;
import io.github.getfithome.entity.WorkoutPlan;

public record WorkoutPlanResponse(
        Long id,
        String name,
        String description,
        LocalDate startDate,
        String status,
        List<WorkoutDayResponse> workoutDays) {

    public static WorkoutPlanResponse from(WorkoutPlan plan) {
        List<WorkoutDayResponse> days = plan.getWorkoutDays().stream()
                .sorted(Comparator.comparing(WorkoutDay::getDayOfWeek))
                .map(WorkoutDayResponse::from)
                .toList();

        return new WorkoutPlanResponse(
                plan.getId(),
                plan.getName(),
                plan.getDescription(),
                plan.getStartDate(),
                plan.getStatus(),
                days);
    }
}
