package io.github.getfithome.dto.workout;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

public record SyncWorkoutSessionsRequest(
        @NotNull(message = "Sessions list is required")
        @Valid
        List<CreateWorkoutSessionRequest> sessions) {
}
