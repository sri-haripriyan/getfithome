package io.github.getfithome.dto.workout;

import io.github.getfithome.enums.DayType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record WorkoutDayRequest(
        @NotNull(message = "Day of week is required")
        @Min(value = 1, message = "Day of week must be between 1 and 7")
        @Max(value = 7, message = "Day of week must be between 1 and 7")
        Integer dayOfWeek,

        @NotNull(message = "Day type is required")
        DayType dayType,

        @Size(max = 255, message = "Notes must not exceed 255 characters")
        String notes) {
}
