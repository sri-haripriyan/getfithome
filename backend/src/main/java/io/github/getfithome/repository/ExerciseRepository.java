package io.github.getfithome.repository;

import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.getfithome.entity.Exercise;

public interface ExerciseRepository extends JpaRepository<Exercise, Long> {

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    @Query("""
            SELECT e FROM Exercise e
            WHERE (:muscleGroup IS NULL OR LOWER(e.muscleGroup) = LOWER(:muscleGroup))
              AND (:equipment IS NULL OR LOWER(e.equipment) = LOWER(:equipment))
            """)
    List<Exercise> findByFilters(
            @Param("muscleGroup") String muscleGroup,
            @Param("equipment") String equipment,
            Sort sort);

    @Query("""
            SELECT (COUNT(w) > 0) FROM WorkoutExercise w
            WHERE w.exercise.id = :exerciseId
            """)
    boolean isReferencedByWorkoutExercise(@Param("exerciseId") Long exerciseId);

    @Query("""
            SELECT (COUNT(s) > 0) FROM SessionExercise s
            WHERE s.exercise.id = :exerciseId
            """)
    boolean isReferencedBySessionExercise(@Param("exerciseId") Long exerciseId);
}
