package io.github.getfithome.service;

import io.github.getfithome.dto.profile.UpdateUserProfileRequest;
import io.github.getfithome.dto.profile.UserProfileResponse;

public interface UserProfileService {

    UserProfileResponse getProfile(Long userId);

    UserProfileResponse updateProfile(Long userId, UpdateUserProfileRequest request);
}
