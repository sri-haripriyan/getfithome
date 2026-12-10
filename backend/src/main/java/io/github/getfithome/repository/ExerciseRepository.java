package io.github.getfithome.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.getfithome.entity.Exercise;

public interface ExerciseRepository extends JpaRepository<Exercise, Long>, JpaSpecificationExecutor<Exercise> {

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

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
