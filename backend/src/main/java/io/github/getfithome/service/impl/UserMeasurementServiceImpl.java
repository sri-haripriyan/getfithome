package io.github.getfithome.service.impl;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.getfithome.dto.profile.CreateUserMeasurementRequest;
import io.github.getfithome.dto.profile.UserMeasurementResponse;
import io.github.getfithome.entity.User;
import io.github.getfithome.entity.UserMeasurement;
import io.github.getfithome.exception.ResourceNotFoundException;
import io.github.getfithome.repository.UserMeasurementRepository;
import io.github.getfithome.repository.UserRepository;
import io.github.getfithome.service.UserMeasurementService;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UserMeasurementServiceImpl implements UserMeasurementService {

    private final UserRepository userRepository;
    private final UserMeasurementRepository measurementRepository;

    @Override
    @Transactional(readOnly = true)
    public UserMeasurementResponse getLatestMeasurement(Long userId) {
        return measurementRepository.findTopByUserIdOrderByCreatedAtDescIdDesc(userId)
                .map(UserMeasurementResponse::from)
                .orElse(null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserMeasurementResponse> getMeasurementHistory(Long userId) {
        return measurementRepository.findAllByUserIdOrderByCreatedAtDescIdDesc(userId).stream()
                .map(UserMeasurementResponse::from)
                .toList();
    }

    @Override
    @Transactional
    public UserMeasurementResponse logMeasurement(Long userId, CreateUserMeasurementRequest request) {
        if (request == null || (request.height() == null && request.weight() == null)) {
            throw new IllegalArgumentException("Provide at least height or weight");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        UserMeasurement measurement = new UserMeasurement();
        measurement.setUser(user);
        measurement.setHeight(request.height());
        measurement.setWeight(request.weight());

        UserMeasurement saved = measurementRepository.save(measurement);
        return UserMeasurementResponse.from(saved);
    }
}
