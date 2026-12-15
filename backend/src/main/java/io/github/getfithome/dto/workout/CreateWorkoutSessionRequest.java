package io.github.getfithome.dto.workout;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import io.github.getfithome.enums.SessionStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreateWorkoutSessionRequest(
        @Size(max = 80, message = "Client session id must not exceed 80 characters")
        String clientSessionId,

        @NotNull(message = "Workout day id is required")
        @Positive(message = "Workout day id must be positive")
        Long workoutDayId,

        @NotNull(message = "Scheduled date is required")
        LocalDate scheduledDate,

        LocalDateTime startedAt,

        LocalDateTime completedAt,

        @Min(value = 0, message = "Duration seconds cannot be negative")
        Integer durationSeconds,

        SessionStatus status,

        @Valid
        List<SessionExerciseRequest> exercises) {
}
