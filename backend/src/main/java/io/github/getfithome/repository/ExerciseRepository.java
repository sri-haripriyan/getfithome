package io.github.getfithome.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.getfithome.entity.Exercise;

public interface ExerciseRepository extends JpaRepository<Exercise, Long>, JpaSpecificationExecutor<Exercise> {

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndIdNot(String name, Long id);

    @Override
    @EntityGraph(attributePaths = "muscleGroups")
    Optional<Exercise> findById(Long id);

    @Override
    @EntityGraph(attributePaths = "muscleGroups")
    List<Exercise> findAll(Specification<Exercise> spec, Sort sort);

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
