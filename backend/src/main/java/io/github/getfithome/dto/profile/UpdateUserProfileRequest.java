package io.github.getfithome.dto.profile;

import java.time.LocalDate;

import io.github.getfithome.enums.ExperienceLevel;
import io.github.getfithome.enums.Gender;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

public record UpdateUserProfileRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 100, message = "Name must not exceed 100 characters")
        String username,

        @Past(message = "Date of birth must be in the past")
        LocalDate dateOfBirth,

        Gender gender,

        ExperienceLevel experienceLevel,

        @Size(max = 50, message = "Fitness goal must not exceed 50 characters")
        String fitnessGoal) {
}
