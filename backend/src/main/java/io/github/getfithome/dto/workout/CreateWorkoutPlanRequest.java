package io.github.getfithome.dto.workout;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateWorkoutPlanRequest(
                @NotBlank(message = "Workout plan name is required") @Size(max = 100, message = "Workout plan name must not exceed 100 characters") String name,

                @Size(max = 255, message = "Description must not exceed 255 characters") String description,

                LocalDate startDate,

                @Size(max = 30, message = "Status must not exceed 30 characters") String status,

                @NotNull(message = "Workout days are required") @Size(min = 7, max = 7, message = "Workout plan must include exactly 7 workout days") List<@Valid WorkoutDayRequest> workoutDays) {
}
