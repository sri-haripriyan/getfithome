package io.github.getfithome.service.impl;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.getfithome.dto.exercise.CreateExerciseRequest;
import io.github.getfithome.dto.exercise.CreateExerciseResponse;
import io.github.getfithome.dto.exercise.ExerciseResponse;
import io.github.getfithome.dto.exercise.UpdateExerciseRequest;
import io.github.getfithome.entity.Exercise;
import io.github.getfithome.exception.ResourceConflictException;
import io.github.getfithome.exception.ResourceNotFoundException;
import io.github.getfithome.repository.ExerciseRepository;
import io.github.getfithome.service.ExerciseService;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ExerciseServiceImpl implements ExerciseService {

    private final ExerciseRepository exerciseRepository;

    @Override
    @Transactional
    public CreateExerciseResponse createExercise(CreateExerciseRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Request body is required");
        }

        String name = normalizeRequiredName(request.name());
        if (exerciseRepository.existsByNameIgnoreCase(name)) {
            throw new ResourceConflictException("An exercise with name '" + name + "' already exists");
        }

        Exercise exercise = new Exercise();
        applyFields(
                exercise,
                name,
                request.muscleGroup(),
                request.equipment(),
                request.instructions());

        Exercise saved = exerciseRepository.save(exercise);
        return CreateExerciseResponse.from(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ExerciseResponse> getAllExercises(String search, String muscleGroup, String equipment) {
        String normalizedSearch = normalizeOptional(search);
        String normalizedMuscleGroup = normalizeOptional(muscleGroup);
        String normalizedEquipment = normalizeOptional(equipment);

        Specification<Exercise> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (normalizedSearch != null) {
                String pattern = "%" + normalizedSearch.toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("muscleGroup"), "")), pattern)));
            }

            if (normalizedMuscleGroup != null) {
                String pattern = "%" + normalizedMuscleGroup.toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.like(
                        cb.lower(cb.coalesce(root.get("muscleGroup"), "")),
                        pattern));
            }

            if (normalizedEquipment != null) {
                String pattern = "%" + normalizedEquipment.toLowerCase(Locale.ROOT) + "%";
                predicates.add(cb.like(
                        cb.lower(cb.coalesce(root.get("equipment"), "")),
                        pattern));
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };

        return exerciseRepository.findAll(spec, Sort.by(Sort.Direction.ASC, "name"))
                .stream()
                .map(ExerciseResponse::from)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ExerciseResponse getExerciseById(Long id) {
        return ExerciseResponse.from(findExerciseOrThrow(id));
    }

    @Override
    @Transactional
    public ExerciseResponse updateExercise(Long id, UpdateExerciseRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Request body is required");
        }

        Exercise exercise = findExerciseOrThrow(id);
        String name = normalizeRequiredName(request.name());

        if (exerciseRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ResourceConflictException("An exercise with name '" + name + "' already exists");
        }

        applyFields(
                exercise,
                name,
                request.muscleGroup(),
                request.equipment(),
                request.instructions());

        Exercise updated = exerciseRepository.save(exercise);
        return ExerciseResponse.from(updated);
    }

    @Override
    @Transactional
    public void deleteExercise(Long id) {
        Exercise exercise = findExerciseOrThrow(id);

        if (exerciseRepository.isReferencedByWorkoutExercise(id)
                || exerciseRepository.isReferencedBySessionExercise(id)) {
            throw new ResourceConflictException(
                    "Cannot delete exercise with id " + id + " because it is used in workouts or sessions");
        }

        exerciseRepository.delete(exercise);
    }

    private Exercise findExerciseOrThrow(Long id) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("Exercise id must be a positive number");
        }
        return exerciseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exercise not found with id: " + id));
    }

    private void applyFields(
            Exercise exercise,
            String normalizedName,
            String muscleGroup,
            String equipment,
            String instructions) {
        exercise.setName(normalizedName);
        exercise.setMuscleGroup(normalizeOptional(muscleGroup));
        exercise.setEquipment(normalizeOptional(equipment));
        exercise.setInstructions(normalizeOptional(instructions));
    }

    private String normalizeRequiredName(String value) {
        String normalized = normalizeOptional(value);
        if (normalized == null) {
            throw new IllegalArgumentException("Exercise name is required");
        }
        return normalized;
    }

    private String normalizeOptional(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
