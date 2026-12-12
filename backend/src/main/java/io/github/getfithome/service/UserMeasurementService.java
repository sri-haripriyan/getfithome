package io.github.getfithome.service;

import java.util.List;

import io.github.getfithome.dto.profile.CreateUserMeasurementRequest;
import io.github.getfithome.dto.profile.UserMeasurementResponse;

public interface UserMeasurementService {

    UserMeasurementResponse getLatestMeasurement(Long userId);

    List<UserMeasurementResponse> getMeasurementHistory(Long userId);

    UserMeasurementResponse logMeasurement(Long userId, CreateUserMeasurementRequest request);
}
