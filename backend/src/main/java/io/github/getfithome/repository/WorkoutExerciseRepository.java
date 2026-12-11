package io.github.getfithome.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import io.github.getfithome.entity.WorkoutExercise;

public interface WorkoutExerciseRepository extends JpaRepository<WorkoutExercise, Long> {

    @EntityGraph(attributePaths = { "exercise", "exercise.muscleGroups" })
    List<WorkoutExercise> findAllByWorkoutDayIdOrderByPositionAscIdAsc(Long workoutDayId);

    @EntityGraph(attributePaths = { "exercise", "exercise.muscleGroups" })
    Optional<WorkoutExercise> findByIdAndWorkoutDayIdAndWorkoutDayWorkoutPlanUserId(
            Long id,
            Long workoutDayId,
            Long userId);

    boolean existsByWorkoutDayIdAndPositionIgnoreCase(Long workoutDayId, String position);

    boolean existsByWorkoutDayIdAndPositionIgnoreCaseAndIdNot(Long workoutDayId, String position, Long id);

    @Query("""
            SELECT (COUNT(s) > 0) FROM SessionExercise s
            WHERE s.workoutExercise.id = :workoutExerciseId
            """)
    boolean isReferencedBySessionExercise(@Param("workoutExerciseId") Long workoutExerciseId);
}
