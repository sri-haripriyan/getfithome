package io.github.getfithome.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import io.github.getfithome.dto.workout.CreateWorkoutSessionRequest;
import io.github.getfithome.dto.workout.ExerciseSetLogRequest;
import io.github.getfithome.dto.workout.SessionExerciseRequest;
import io.github.getfithome.dto.workout.WorkoutSessionResponse;
import io.github.getfithome.entity.Exercise;
import io.github.getfithome.entity.User;
import io.github.getfithome.entity.WorkoutDay;
import io.github.getfithome.entity.WorkoutExercise;
import io.github.getfithome.entity.WorkoutPlan;
import io.github.getfithome.entity.WorkoutSession;
import io.github.getfithome.enums.ExerciseStatus;
import io.github.getfithome.enums.SessionStatus;
import io.github.getfithome.repository.ExerciseRepository;
import io.github.getfithome.repository.UserRepository;
import io.github.getfithome.repository.WorkoutDayRepository;
import io.github.getfithome.repository.WorkoutExerciseRepository;
import io.github.getfithome.repository.WorkoutSessionRepository;

@ExtendWith(MockitoExtension.class)
class WorkoutSessionServiceImplTest {

    @Mock
    private WorkoutSessionRepository workoutSessionRepository;
    @Mock
    private WorkoutDayRepository workoutDayRepository;
    @Mock
    private WorkoutExerciseRepository workoutExerciseRepository;
    @Mock
    private ExerciseRepository exerciseRepository;
    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private WorkoutSessionServiceImpl workoutSessionService;

    @Test
    void syncSession_persistsSessionWithExercisesAndSets() {
        User user = new User();
        user.setId(1L);

        WorkoutPlan plan = new WorkoutPlan();
        plan.setId(10L);
        plan.setName("Home Split");

        WorkoutDay day = new WorkoutDay();
        day.setId(20L);
        day.setDayOfWeek(2);
        day.setWorkoutPlan(plan);

        Exercise exercise = new Exercise();
        exercise.setId(30L);
        exercise.setName("Push Up");

        WorkoutExercise workoutExercise = new WorkoutExercise();
        workoutExercise.setId(40L);
        workoutExercise.setTargetSets(3);
        workoutExercise.setTargetReps(12);

        when(workoutSessionRepository.findByUserIdAndClientSessionId(1L, "offline-123"))
                .thenReturn(Optional.empty());
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(workoutDayRepository.findByIdAndWorkoutPlanUserId(20L, 1L)).thenReturn(Optional.of(day));
        when(exerciseRepository.findById(30L)).thenReturn(Optional.of(exercise));
        when(workoutExerciseRepository.findByIdAndWorkoutDayIdAndWorkoutDayWorkoutPlanUserId(40L, 20L, 1L))
                .thenReturn(Optional.of(workoutExercise));
        when(workoutSessionRepository.save(any(WorkoutSession.class))).thenAnswer(inv -> {
            WorkoutSession saved = inv.getArgument(0);
            saved.setId(99L);
            return saved;
        });

        CreateWorkoutSessionRequest request = new CreateWorkoutSessionRequest(
                "offline-123",
                20L,
                LocalDate.of(2026, 12, 15),
                LocalDateTime.of(2026, 12, 15, 9, 0),
                LocalDateTime.of(2026, 12, 15, 9, 25),
                1500,
                SessionStatus.COMPLETED,
                List.of(new SessionExerciseRequest(
                        40L,
                        30L,
                        1,
                        ExerciseStatus.COMPLETED,
                        List.of(
                                new ExerciseSetLogRequest(1, 12, null, null),
                                new ExerciseSetLogRequest(2, 10, null, null)))));

        WorkoutSessionResponse response = workoutSessionService.syncSession(1L, request);

        assertThat(response.id()).isEqualTo(99L);
        assertThat(response.clientSessionId()).isEqualTo("offline-123");
        assertThat(response.planName()).isEqualTo("Home Split");
        assertThat(response.dayName()).isEqualTo("Tuesday");
        assertThat(response.exercises()).hasSize(1);
        assertThat(response.exercises().get(0).sets()).hasSize(2);
    }

    @Test
    void syncSession_returnsExistingSession_whenClientSessionIdAlreadySynced() {
        WorkoutPlan plan = new WorkoutPlan();
        plan.setId(10L);
        plan.setName("Home Split");

        WorkoutDay day = new WorkoutDay();
        day.setId(20L);
        day.setDayOfWeek(1);
        day.setWorkoutPlan(plan);

        WorkoutSession existing = new WorkoutSession();
        existing.setId(55L);
        existing.setClientSessionId("offline-123");
        existing.setWorkoutDay(day);
        existing.setScheduledDate(LocalDate.of(2026, 12, 15));
        existing.setDurationSeconds(600);
        existing.setStatus(SessionStatus.COMPLETED);

        when(workoutSessionRepository.findByUserIdAndClientSessionId(1L, "offline-123"))
                .thenReturn(Optional.of(existing));

        CreateWorkoutSessionRequest request = new CreateWorkoutSessionRequest(
                "offline-123",
                20L,
                LocalDate.of(2026, 12, 15),
                null,
                null,
                600,
                SessionStatus.COMPLETED,
                List.of());

        WorkoutSessionResponse response = workoutSessionService.syncSession(1L, request);

        assertThat(response.id()).isEqualTo(55L);
        verify(workoutSessionRepository, never()).save(any());
    }
}
