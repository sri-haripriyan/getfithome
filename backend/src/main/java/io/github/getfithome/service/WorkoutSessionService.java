package io.github.getfithome.service;

import java.time.LocalDate;
import java.util.List;

import io.github.getfithome.dto.workout.CreateWorkoutSessionRequest;
import io.github.getfithome.dto.workout.WorkoutSessionResponse;

public interface WorkoutSessionService {

    WorkoutSessionResponse syncSession(Long userId, CreateWorkoutSessionRequest request);

    List<WorkoutSessionResponse> syncSessions(Long userId, List<CreateWorkoutSessionRequest> requests);

    List<WorkoutSessionResponse> getSessions(Long userId, LocalDate date);
}
