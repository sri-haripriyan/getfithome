package io.github.getfithome.service;

import java.util.List;

import io.github.getfithome.dto.workout.CreateWorkoutPlanRequest;
import io.github.getfithome.dto.workout.WorkoutPlanResponse;

public interface WorkoutPlanService {

    WorkoutPlanResponse createWorkoutPlan(Long userId, CreateWorkoutPlanRequest request);

    List<WorkoutPlanResponse> getWorkoutPlans(Long userId);

    WorkoutPlanResponse getActiveWorkoutPlan(Long userId);

    WorkoutPlanResponse activateWorkoutPlan(Long userId, Long planId);

    WorkoutPlanResponse deactivateWorkoutPlan(Long userId, Long planId);

    WorkoutPlanResponse getWorkoutPlanById(Long userId, Long planId);
}
