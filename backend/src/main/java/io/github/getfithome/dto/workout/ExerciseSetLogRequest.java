package io.github.getfithome.dto.workout;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record ExerciseSetLogRequest(
        @NotNull(message = "Set number is required")
        @Min(value = 1, message = "Set number must be at least 1")
        Integer setNumber,

        @Min(value = 0, message = "Actual reps cannot be negative")
        Integer actualReps,

        @DecimalMin(value = "0.0", message = "Actual weight cannot be negative")
        BigDecimal actualWeight,

        @Min(value = 0, message = "Rest seconds cannot be negative")
        Integer restSeconds) {
}
