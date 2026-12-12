package io.github.getfithome.service.impl;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.getfithome.dto.workout.CreateWorkoutExerciseRequest;
import io.github.getfithome.dto.workout.UpdateWorkoutExerciseRequest;
import io.github.getfithome.dto.workout.WorkoutExerciseResponse;
import io.github.getfithome.entity.Exercise;
import io.github.getfithome.entity.WorkoutDay;
import io.github.getfithome.entity.WorkoutExercise;
import io.github.getfithome.enums.DayType;
import io.github.getfithome.exception.ResourceConflictException;
import io.github.getfithome.exception.ResourceNotFoundException;
import io.github.getfithome.repository.ExerciseRepository;
import io.github.getfithome.repository.WorkoutDayRepository;
import io.github.getfithome.repository.WorkoutExerciseRepository;
import io.github.getfithome.service.WorkoutExerciseService;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class WorkoutExerciseServiceImpl implements WorkoutExerciseService {

    private final WorkoutDayRepository workoutDayRepository;
    private final ExerciseRepository exerciseRepository;
    private final WorkoutExerciseRepository workoutExerciseRepository;

    @Override
    @Transactional
    public WorkoutExerciseResponse addExerciseToWorkoutDay(
            Long userId,
            Long workoutDayId,
            CreateWorkoutExerciseRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Request body is required");
        }

        WorkoutDay workoutDay = findOwnedWorkoutDay(userId, workoutDayId);
        ensureTrainingDay(workoutDay);

        Exercise exercise = findExerciseOrThrow(request.exerciseId());
        String position = normalizeRequiredPosition(request.position());

        if (workoutExerciseRepository.existsByWorkoutDayIdAndPositionIgnoreCase(workoutDayId, position)) {
            throw new ResourceConflictException(
                    "Position '" + position + "' is already taken in workout day " + workoutDayId);
        }

        WorkoutExercise workoutExercise = new WorkoutExercise();
        workoutExercise.setWorkoutDay(workoutDay);
        workoutExercise.setExercise(exercise);
        workoutExercise.setPosition(position);
        workoutExercise.setTargetSets(request.targetSets());
        workoutExercise.setTargetReps(request.targetReps());
        workoutExercise.setRestSeconds(request.restSeconds());

        WorkoutExercise saved = workoutExerciseRepository.save(workoutExercise);
        touchWorkoutPlan(workoutDay);
        return WorkoutExerciseResponse.from(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkoutExerciseResponse> getExercisesForWorkoutDay(Long userId, Long workoutDayId) {
        findOwnedWorkoutDay(userId, workoutDayId);

        return workoutExerciseRepository.findAllByWorkoutDayIdOrderByPositionAscIdAsc(workoutDayId).stream()
                .map(WorkoutExerciseResponse::from)
                .toList();
    }

    @Override
    @Transactional
    public WorkoutExerciseResponse updateWorkoutExercise(
            Long userId,
            Long workoutDayId,
            Long workoutExerciseId,
            UpdateWorkoutExerciseRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Request body is required");
        }

        WorkoutDay workoutDay = findOwnedWorkoutDay(userId, workoutDayId);
        ensureTrainingDay(workoutDay);

        WorkoutExercise workoutExercise = workoutExerciseRepository
                .findByIdAndWorkoutDayIdAndWorkoutDayWorkoutPlanUserId(workoutExerciseId, workoutDayId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Workout exercise not found with id: " + workoutExerciseId));

        Exercise exercise = findExerciseOrThrow(request.exerciseId());
        String position = normalizeRequiredPosition(request.position());

        if (workoutExerciseRepository.existsByWorkoutDayIdAndPositionIgnoreCaseAndIdNot(
                workoutDayId, position, workoutExerciseId)) {
            throw new ResourceConflictException(
                    "Position '" + position + "' is already taken in workout day " + workoutDayId);
        }

        workoutExercise.setExercise(exercise);
        workoutExercise.setPosition(position);
        workoutExercise.setTargetSets(request.targetSets());
        workoutExercise.setTargetReps(request.targetReps());
        workoutExercise.setRestSeconds(request.restSeconds());

        WorkoutExercise updated = workoutExerciseRepository.save(workoutExercise);
        touchWorkoutPlan(workoutDay);
        return WorkoutExerciseResponse.from(updated);
    }

    @Override
    @Transactional
    public void deleteWorkoutExercise(Long userId, Long workoutDayId, Long workoutExerciseId) {
        WorkoutExercise workoutExercise = workoutExerciseRepository
                .findByIdAndWorkoutDayIdAndWorkoutDayWorkoutPlanUserId(workoutExerciseId, workoutDayId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Workout exercise not found with id: " + workoutExerciseId));

        if (workoutExerciseRepository.isReferencedBySessionExercise(workoutExerciseId)) {
            throw new ResourceConflictException(
                    "Cannot delete workout exercise with id " + workoutExerciseId
                            + " because it is referenced by workout sessions");
        }

        workoutExerciseRepository.delete(workoutExercise);
    }

    private WorkoutDay findOwnedWorkoutDay(Long userId, Long workoutDayId) {
        return workoutDayRepository.findByIdAndWorkoutPlanUserId(workoutDayId, userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Workout day not found with id: " + workoutDayId));
    }

    private Exercise findExerciseOrThrow(Long exerciseId) {
        return exerciseRepository.findById(exerciseId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Exercise not found with id: " + exerciseId));
    }

    private void ensureTrainingDay(WorkoutDay workoutDay) {
        if (workoutDay.getDayType() == DayType.REST) {
            throw new IllegalArgumentException(
                    "Cannot add or modify exercises on a REST day (workout day id: " + workoutDay.getId() + ")");
        }
    }

    private void touchWorkoutPlan(WorkoutDay workoutDay) {
        if (workoutDay.getWorkoutPlan() != null) {
            workoutDay.getWorkoutPlan().setUpdatedAt(java.time.LocalDateTime.now());
        }
    }

    private String normalizeRequiredPosition(String position) {
        if (position == null || position.trim().isEmpty()) {
            throw new IllegalArgumentException("Position is required");
        }
        return position.trim();
    }
}
