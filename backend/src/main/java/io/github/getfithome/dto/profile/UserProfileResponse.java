package io.github.getfithome.dto.profile;

import java.time.LocalDate;

import io.github.getfithome.entity.User;
import io.github.getfithome.entity.UserProfile;
import io.github.getfithome.enums.ExperienceLevel;
import io.github.getfithome.enums.Gender;

public record UserProfileResponse(
        Long userId,
        String username,
        String email,
        String profileImageUrl,
        LocalDate dateOfBirth,
        Gender gender,
        ExperienceLevel experienceLevel,
        String fitnessGoal) {

    public static UserProfileResponse from(User user, UserProfile profile) {
        return new UserProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getProfileImageUrl(),
                profile != null ? profile.getDateOfBirth() : null,
                profile != null ? profile.getGender() : null,
                profile != null ? profile.getExperienceLevel() : null,
                profile != null ? profile.getFitnessGoal() : null);
    }
}
