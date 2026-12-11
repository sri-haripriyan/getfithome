package io.github.getfithome.service.impl;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.getfithome.dto.exercise.CreateExerciseRequest;
import io.github.getfithome.dto.exercise.CreateExerciseResponse;
import io.github.getfithome.dto.exercise.ExerciseResponse;
import io.github.getfithome.dto.exercise.UpdateExerciseRequest;
import io.github.getfithome.entity.Exercise;
import io.github.getfithome.entity.MuscleGroup;
import io.github.getfithome.exception.ResourceConflictException;
import io.github.getfithome.exception.ResourceNotFoundException;
import io.github.getfithome.repository.ExerciseRepository;
import io.github.getfithome.repository.MuscleGroupRepository;
import io.github.getfithome.service.ExerciseService;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ExerciseServiceImpl implements ExerciseService {

    private final ExerciseRepository exerciseRepository;
    private final MuscleGroupRepository muscleGroupRepository;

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
                resolveMuscleGroups(request.muscleGroups()),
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

            if (normalizedSearch != null || normalizedMuscleGroup != null) {
                if (query != null) {
                    query.distinct(true);
                }
                Join<Exercise, MuscleGroup> mgJoin = root.join("muscleGroups", JoinType.LEFT);

                if (normalizedSearch != null) {
                    String pattern = "%" + normalizedSearch.toLowerCase(Locale.ROOT) + "%";
                    predicates.add(cb.or(
                            cb.like(cb.lower(root.get("name")), pattern),
                            cb.like(cb.lower(cb.coalesce(mgJoin.get("name"), "")), pattern)));
                }

                if (normalizedMuscleGroup != null) {
                    String pattern = "%" + normalizedMuscleGroup.toLowerCase(Locale.ROOT) + "%";
                    predicates.add(cb.like(
                            cb.lower(cb.coalesce(mgJoin.get("name"), "")),
                            pattern));
                }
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
                resolveMuscleGroups(request.muscleGroups()),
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
                    "Cannot delete exercise \"" + exercise.getName()
                            + "\" because it is used in workouts or sessions");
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

    private Set<MuscleGroup> resolveMuscleGroups(List<String> rawMuscleGroups) {
        Set<MuscleGroup> resolved = new LinkedHashSet<>();
        if (rawMuscleGroups == null || rawMuscleGroups.isEmpty()) {
            return resolved;
        }

        Map<String, String> uniqueNames = new LinkedHashMap<>();
        for (String raw : rawMuscleGroups) {
            String normalized = normalizeOptional(raw);
            if (normalized != null) {
                if (normalized.length() > 100) {
                    throw new IllegalArgumentException("Muscle group must not exceed 100 characters");
                }
                uniqueNames.putIfAbsent(normalized.toLowerCase(Locale.ROOT), normalized);
            }
        }

        for (String groupName : uniqueNames.values()) {
            MuscleGroup group = muscleGroupRepository.findByNameIgnoreCase(groupName)
                    .orElseGet(() -> {
                        MuscleGroup created = new MuscleGroup();
                        created.setName(groupName);
                        return muscleGroupRepository.save(created);
                    });
            resolved.add(group);
        }

        return resolved;
    }

    private void applyFields(
            Exercise exercise,
            String normalizedName,
            Set<MuscleGroup> muscleGroups,
            String equipment,
            String instructions) {
        exercise.setName(normalizedName);
        exercise.getMuscleGroups().clear();
        exercise.getMuscleGroups().addAll(muscleGroups);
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
