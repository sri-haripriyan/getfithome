package io.github.getfithome.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import io.github.getfithome.entity.WorkoutPlan;

public interface WorkoutPlanRepository extends JpaRepository<WorkoutPlan, Long> {

    @EntityGraph(attributePaths = { "workoutDays" })
    List<WorkoutPlan> findAllByUserIdOrderByIdDesc(Long userId);

    @EntityGraph(attributePaths = { "workoutDays" })
    Optional<WorkoutPlan> findByIdAndUserId(Long id, Long userId);

    @EntityGraph(attributePaths = { "workoutDays" })
    Optional<WorkoutPlan> findFirstByUserIdAndStatusIgnoreCaseOrderByUpdatedAtDescIdDesc(
            Long userId,
            String status);

    List<WorkoutPlan> findAllByUserIdAndStatusIgnoreCase(Long userId, String status);
}
