package io.github.getfithome.service;

import java.util.List;

import io.github.getfithome.dto.workout.CreateWorkoutExerciseRequest;
import io.github.getfithome.dto.workout.UpdateWorkoutExerciseRequest;
import io.github.getfithome.dto.workout.WorkoutExerciseResponse;

public interface WorkoutExerciseService {

    WorkoutExerciseResponse addExerciseToWorkoutDay(
            Long userId,
            Long workoutDayId,
            CreateWorkoutExerciseRequest request);

    List<WorkoutExerciseResponse> getExercisesForWorkoutDay(Long userId, Long workoutDayId);

    WorkoutExerciseResponse updateWorkoutExercise(
            Long userId,
            Long workoutDayId,
            Long workoutExerciseId,
            UpdateWorkoutExerciseRequest request);

    void deleteWorkoutExercise(Long userId, Long workoutDayId, Long workoutExerciseId);
}
