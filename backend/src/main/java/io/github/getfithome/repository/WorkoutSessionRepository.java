package io.github.getfithome.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import io.github.getfithome.entity.WorkoutSession;

public interface WorkoutSessionRepository extends JpaRepository<WorkoutSession, Long> {

    @EntityGraph(attributePaths = {
            "workoutDay",
            "workoutDay.workoutPlan"
    })
    Optional<WorkoutSession> findByUserIdAndClientSessionId(Long userId, String clientSessionId);

    @EntityGraph(attributePaths = {
            "workoutDay",
            "workoutDay.workoutPlan"
    })
    List<WorkoutSession> findAllByUserIdOrderByScheduledDateDescCompletedAtDescIdDesc(Long userId);

    @EntityGraph(attributePaths = {
            "workoutDay",
            "workoutDay.workoutPlan"
    })
    List<WorkoutSession> findAllByUserIdAndScheduledDateOrderByCompletedAtDescIdDesc(
            Long userId,
            LocalDate scheduledDate);
}
