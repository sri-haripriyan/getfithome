package io.github.getfithome.dto.workout;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.TextStyle;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

import io.github.getfithome.entity.ExerciseSetLog;
import io.github.getfithome.entity.SessionExercise;
import io.github.getfithome.entity.WorkoutDay;
import io.github.getfithome.entity.WorkoutExercise;
import io.github.getfithome.entity.WorkoutPlan;
import io.github.getfithome.entity.WorkoutSession;
import io.github.getfithome.enums.ExerciseStatus;
import io.github.getfithome.enums.SessionStatus;

public record WorkoutSessionResponse(
        Long id,
        String clientSessionId,
        Long planId,
        String planName,
        Long workoutDayId,
        String dayName,
        LocalDate scheduledDate,
        LocalDateTime startedAt,
        LocalDateTime completedAt,
        Integer durationSeconds,
        SessionStatus status,
        List<SessionExerciseResponse> exercises) {

    public record SessionExerciseResponse(
            Long id,
            Long workoutExerciseId,
            Long exerciseId,
            String exerciseName,
            Integer position,
            ExerciseStatus status,
            Integer targetSets,
            Integer targetReps,
            List<ExerciseSetLogResponse> sets) {
        public static SessionExerciseResponse from(SessionExercise se) {
            WorkoutExercise we = se.getWorkoutExercise();
            List<ExerciseSetLogResponse> setResponses = se.getExerciseSetLogs().stream()
                    .sorted(Comparator.comparing(ExerciseSetLog::getSetNumber))
                    .map(ExerciseSetLogResponse::from)
                    .toList();

            return new SessionExerciseResponse(
                    se.getId(),
                    we != null ? we.getId() : null,
                    se.getExercise().getId(),
                    se.getExercise().getName(),
                    se.getPosition(),
                    se.getStatus(),
                    we != null ? we.getTargetSets() : setResponses.size(),
                    we != null ? we.getTargetReps() : null,
                    setResponses);
        }
    }

    public record ExerciseSetLogResponse(
            Integer setNumber,
            Integer actualReps,
            BigDecimal actualWeight,
            Integer restSeconds) {
        public static ExerciseSetLogResponse from(ExerciseSetLog log) {
            return new ExerciseSetLogResponse(
                    log.getSetNumber(),
                    log.getActualReps(),
                    log.getActualWeight(),
                    log.getRestSeconds());
        }
    }

    public static WorkoutSessionResponse from(WorkoutSession session) {
        WorkoutDay day = session.getWorkoutDay();
        WorkoutPlan plan = day.getWorkoutPlan();
        String dayName = DayOfWeek.of(day.getDayOfWeek())
                .getDisplayName(TextStyle.FULL, Locale.ENGLISH);

        List<SessionExerciseResponse> exerciseResponses = session.getSessionExercises().stream()
                .sorted(Comparator.comparing(SessionExercise::getPosition))
                .map(SessionExerciseResponse::from)
                .toList();

        return new WorkoutSessionResponse(
                session.getId(),
                session.getClientSessionId(),
                plan.getId(),
                plan.getName(),
                day.getId(),
                dayName,
                session.getScheduledDate(),
                session.getStartedAt(),
                session.getCompletedAt(),
                session.getDurationSeconds(),
                session.getStatus(),
                exerciseResponses);
    }
}
