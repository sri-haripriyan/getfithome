package io.github.getfithome.service;

import java.util.List;

import io.github.getfithome.dto.exercise.CreateExerciseRequest;
import io.github.getfithome.dto.exercise.CreateExerciseResponse;
import io.github.getfithome.dto.exercise.ExerciseResponse;
import io.github.getfithome.dto.exercise.UpdateExerciseRequest;

public interface ExerciseService {

    CreateExerciseResponse createExercise(CreateExerciseRequest request);

    List<ExerciseResponse> getAllExercises(String search, String muscleGroup, String equipment);

    ExerciseResponse getExerciseById(Long id);

    ExerciseResponse updateExercise(Long id, UpdateExerciseRequest request);

    void deleteExercise(Long id);
}
