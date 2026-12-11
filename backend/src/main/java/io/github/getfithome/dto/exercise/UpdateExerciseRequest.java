package io.github.getfithome.dto.exercise;

import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateExerciseRequest(
        @NotBlank(message = "Exercise name is required")
        @Size(max = 150, message = "Exercise name must not exceed 150 characters")
        String name,

        @Size(max = 20, message = "An exercise can belong to at most 20 muscle groups")
        List<@NotBlank(message = "Muscle group name must not be blank")
             @Size(max = 100, message = "Muscle group must not exceed 100 characters") String> muscleGroups,

        @Size(max = 100, message = "Equipment must not exceed 100 characters")
        String equipment,

        @Size(max = 10000, message = "Instructions must not exceed 10000 characters")
        String instructions) {
}
