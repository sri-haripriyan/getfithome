package io.github.getfithome.dto.exercise;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateExerciseRequest(
        @NotBlank(message = "Exercise name is required")
        @Size(max = 150, message = "Exercise name must not exceed 150 characters")
        String name,

        @Size(max = 100, message = "Muscle group must not exceed 100 characters")
        String muscleGroup,

        @Size(max = 100, message = "Equipment must not exceed 100 characters")
        String equipment,

        @Size(max = 10000, message = "Instructions must not exceed 10000 characters")
        String instructions) {
}
