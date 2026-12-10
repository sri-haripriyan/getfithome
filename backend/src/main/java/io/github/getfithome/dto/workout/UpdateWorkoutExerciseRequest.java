package io.github.getfithome.dto.workout;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record UpdateWorkoutExerciseRequest(
        @NotNull(message = "Exercise id is required")
        @Positive(message = "Exercise id must be a positive number")
        Long exerciseId,

        @NotBlank(message = "Position is required")
        @Size(max = 255, message = "Position must not exceed 255 characters")
        String position,

        @NotNull(message = "Target sets is required")
        @Min(value = 1, message = "Target sets must be at least 1")
        Integer targetSets,

        @NotNull(message = "Target reps is required")
        @Min(value = 1, message = "Target reps must be at least 1")
        Integer targetReps,

        @Min(value = 0, message = "Rest seconds must be 0 or greater")
        Integer restSeconds) {
}
