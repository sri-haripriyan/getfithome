package io.github.getfithome.service;

import java.util.List;

import io.github.getfithome.dto.workout.WorkoutPlanResponse;
import io.github.getfithome.dto.workout.CreateWorkoutPlanRequest;

public interface WorkoutPlanService {

    WorkoutPlanResponse createWorkoutPlan(Long userId, CreateWorkoutPlanRequest request);

    List<WorkoutPlanResponse> getWorkoutPlans(Long userId);

    WorkoutPlanResponse getWorkoutPlanById(Long userId, Long planId);
}
