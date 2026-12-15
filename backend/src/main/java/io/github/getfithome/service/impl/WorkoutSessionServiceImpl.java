package io.github.getfithome.service.impl;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.getfithome.dto.workout.CreateWorkoutSessionRequest;
import io.github.getfithome.dto.workout.ExerciseSetLogRequest;
import io.github.getfithome.dto.workout.SessionExerciseRequest;
import io.github.getfithome.dto.workout.WorkoutSessionResponse;
import io.github.getfithome.entity.Exercise;
import io.github.getfithome.entity.ExerciseSetLog;
import io.github.getfithome.entity.SessionExercise;
import io.github.getfithome.entity.User;
import io.github.getfithome.entity.WorkoutDay;
import io.github.getfithome.entity.WorkoutExercise;
import io.github.getfithome.entity.WorkoutSession;
import io.github.getfithome.enums.ExerciseStatus;
import io.github.getfithome.enums.SessionStatus;
import io.github.getfithome.exception.ResourceNotFoundException;
import io.github.getfithome.repository.ExerciseRepository;
import io.github.getfithome.repository.UserRepository;
import io.github.getfithome.repository.WorkoutDayRepository;
import io.github.getfithome.repository.WorkoutExerciseRepository;
import io.github.getfithome.repository.WorkoutSessionRepository;
import io.github.getfithome.service.WorkoutSessionService;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class WorkoutSessionServiceImpl implements WorkoutSessionService {

    private final WorkoutSessionRepository workoutSessionRepository;
    private final WorkoutDayRepository workoutDayRepository;
    private final WorkoutExerciseRepository workoutExerciseRepository;
    private final ExerciseRepository exerciseRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public WorkoutSessionResponse syncSession(Long userId, CreateWorkoutSessionRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Workout session request is required");
        }

        String normalizedClientId = normalizeOptional(request.clientSessionId());
        if (normalizedClientId != null) {
            Optional<WorkoutSession> existing = workoutSessionRepository
                    .findByUserIdAndClientSessionId(userId, normalizedClientId);
            if (existing.isPresent()) {
                return WorkoutSessionResponse.from(existing.get());
            }
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        WorkoutDay workoutDay = workoutDayRepository.findByIdAndWorkoutPlanUserId(request.workoutDayId(), userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Workout day not found with id: " + request.workoutDayId()));

        WorkoutSession session = new WorkoutSession();
        session.setUser(user);
        session.setClientSessionId(normalizedClientId);
        session.setWorkoutDay(workoutDay);
        session.setScheduledDate(request.scheduledDate());
        LocalDateTime completedAt = request.completedAt() != null ? request.completedAt() : LocalDateTime.now();
        session.setCompletedAt(completedAt);
        session.setStartedAt(request.startedAt() != null ? request.startedAt() : completedAt);
        session.setDurationSeconds(request.durationSeconds() != null ? request.durationSeconds() : 0);
        session.setStatus(request.status() != null ? request.status() : SessionStatus.COMPLETED);

        List<SessionExerciseRequest> exerciseRequests = request.exercises() != null
                ? request.exercises()
                : List.of();

        for (SessionExerciseRequest exReq : exerciseRequests) {
            Exercise exercise = exerciseRepository.findById(exReq.exerciseId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Exercise not found with id: " + exReq.exerciseId()));

            WorkoutExercise workoutExercise = null;
            if (exReq.workoutExerciseId() != null) {
                workoutExercise = workoutExerciseRepository
                        .findByIdAndWorkoutDayIdAndWorkoutDayWorkoutPlanUserId(
                                exReq.workoutExerciseId(),
                                workoutDay.getId(),
                                userId)
                        .orElse(null);
            }

            SessionExercise sessionExercise = new SessionExercise();
            sessionExercise.setWorkoutSession(session);
            sessionExercise.setExercise(exercise);
            sessionExercise.setWorkoutExercise(workoutExercise);
            sessionExercise.setPosition(exReq.position());
            sessionExercise.setStatus(exReq.status() != null ? exReq.status() : ExerciseStatus.COMPLETED);
            sessionExercise.setCompletedAt(completedAt);

            List<ExerciseSetLogRequest> setRequests = exReq.sets() != null ? exReq.sets() : List.of();
            for (ExerciseSetLogRequest setReq : setRequests) {
                ExerciseSetLog setLog = new ExerciseSetLog();
                setLog.setSessionExercise(sessionExercise);
                setLog.setSetNumber(setReq.setNumber());
                setLog.setActualReps(setReq.actualReps() != null ? setReq.actualReps() : 0);
                setLog.setActualWeight(setReq.actualWeight());
                setLog.setRestSeconds(setReq.restSeconds());
                setLog.setCompletedAt(completedAt);
                sessionExercise.getExerciseSetLogs().add(setLog);
            }

            session.getSessionExercises().add(sessionExercise);
        }

        WorkoutSession saved = workoutSessionRepository.save(session);
        return WorkoutSessionResponse.from(saved);
    }

    @Override
    @Transactional
    public List<WorkoutSessionResponse> syncSessions(Long userId, List<CreateWorkoutSessionRequest> requests) {
        if (requests == null || requests.isEmpty()) {
            return List.of();
        }
        List<WorkoutSessionResponse> synced = new ArrayList<>(requests.size());
        for (CreateWorkoutSessionRequest req : requests) {
            synced.add(syncSession(userId, req));
        }
        return synced;
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkoutSessionResponse> getSessions(Long userId, LocalDate date) {
        List<WorkoutSession> sessions = date != null
                ? workoutSessionRepository.findAllByUserIdAndScheduledDateOrderByCompletedAtDescIdDesc(userId, date)
                : workoutSessionRepository.findAllByUserIdOrderByScheduledDateDescCompletedAtDescIdDesc(userId);
        return sessions.stream().map(WorkoutSessionResponse::from).toList();
    }

    private String normalizeOptional(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
