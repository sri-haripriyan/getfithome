package io.github.getfithome.dto.workout;

import java.util.Comparator;
import java.util.List;

import io.github.getfithome.entity.WorkoutDay;
import io.github.getfithome.enums.DayType;

public record WorkoutDayResponse(
        Long id,
        Integer dayOfWeek,
        DayType dayType,
        String notes,
        List<WorkoutExerciseResponse> exercises) {

    public static WorkoutDayResponse from(WorkoutDay day) {
        List<WorkoutExerciseResponse> exerciseResponses = day.getWorkoutExercises().stream()
                .sorted(Comparator.comparing(
                        we -> we.getPosition() == null ? "" : we.getPosition()))
                .map(WorkoutExerciseResponse::from)
                .toList();

        return new WorkoutDayResponse(
                day.getId(),
                day.getDayOfWeek(),
                day.getDayType(),
                day.getNotes(),
                exerciseResponses);
    }
}
