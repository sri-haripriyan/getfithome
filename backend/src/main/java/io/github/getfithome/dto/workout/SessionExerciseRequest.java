package io.github.getfithome.dto.workout;

import java.util.List;

import io.github.getfithome.enums.ExerciseStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record SessionExerciseRequest(
        @Positive(message = "Workout exercise id must be positive")
        Long workoutExerciseId,

        @NotNull(message = "Exercise id is required")
        @Positive(message = "Exercise id must be positive")
        Long exerciseId,

        @NotNull(message = "Position is required")
        @Min(value = 1, message = "Position must be at least 1")
        Integer position,

        ExerciseStatus status,

        @Valid
        List<ExerciseSetLogRequest> sets) {
}
