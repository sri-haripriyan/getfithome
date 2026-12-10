package io.github.getfithome.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import io.github.getfithome.entity.WorkoutDay;

public interface WorkoutDayRepository extends JpaRepository<WorkoutDay, Long> {

    @EntityGraph(attributePaths = { "workoutPlan" })
    Optional<WorkoutDay> findByIdAndWorkoutPlanUserId(Long id, Long userId);
}
