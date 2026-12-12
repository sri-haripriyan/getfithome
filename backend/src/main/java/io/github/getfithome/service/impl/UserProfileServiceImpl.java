package io.github.getfithome.service.impl;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.getfithome.dto.profile.UpdateUserProfileRequest;
import io.github.getfithome.dto.profile.UserProfileResponse;
import io.github.getfithome.entity.User;
import io.github.getfithome.entity.UserProfile;
import io.github.getfithome.exception.ResourceNotFoundException;
import io.github.getfithome.repository.UserProfileRepository;
import io.github.getfithome.repository.UserRepository;
import io.github.getfithome.service.UserProfileService;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UserProfileServiceImpl implements UserProfileService {

    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;

    @Override
    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(Long userId) {
        User user = findUserOrThrow(userId);
        UserProfile profile = userProfileRepository.findByUserId(userId).orElse(null);
        return UserProfileResponse.from(user, profile);
    }

    @Override
    @Transactional
    public UserProfileResponse updateProfile(Long userId, UpdateUserProfileRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Request body is required");
        }

        User user = findUserOrThrow(userId);
        String trimmedName = request.username() == null ? "" : request.username().trim();
        if (trimmedName.isEmpty()) {
            throw new IllegalArgumentException("Name is required");
        }
        user.setUsername(trimmedName);
        userRepository.save(user);

        UserProfile profile = userProfileRepository.findByUserId(userId)
                .orElseGet(() -> {
                    UserProfile created = new UserProfile();
                    created.setUser(user);
                    return created;
                });

        profile.setDateOfBirth(request.dateOfBirth());
        profile.setGender(request.gender());
        profile.setExperienceLevel(request.experienceLevel());
        profile.setFitnessGoal(normalizeOptional(request.fitnessGoal()));

        UserProfile savedProfile = userProfileRepository.save(profile);
        return UserProfileResponse.from(user, savedProfile);
    }

    private User findUserOrThrow(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
    }

    private String normalizeOptional(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
