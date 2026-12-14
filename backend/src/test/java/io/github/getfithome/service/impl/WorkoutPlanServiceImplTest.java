package io.github.getfithome.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.IntStream;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import io.github.getfithome.dto.workout.CreateWorkoutPlanRequest;
import io.github.getfithome.dto.workout.WorkoutDayRequest;
import io.github.getfithome.dto.workout.WorkoutPlanResponse;
import io.github.getfithome.entity.User;
import io.github.getfithome.entity.WorkoutPlan;
import io.github.getfithome.enums.DayType;
import io.github.getfithome.exception.ResourceNotFoundException;
import io.github.getfithome.repository.UserRepository;
import io.github.getfithome.repository.WorkoutPlanRepository;

@ExtendWith(MockitoExtension.class)
class WorkoutPlanServiceImplTest {

    @Mock
    private WorkoutPlanRepository workoutPlanRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private WorkoutPlanServiceImpl workoutPlanService;

    @Test
    void createWorkoutPlan_createsPlanWithSevenSortedDays_andDeactivatesPreviousActive() {
        User user = new User();
        user.setId(1L);

        WorkoutPlan previousActive = new WorkoutPlan();
        previousActive.setId(5L);
        previousActive.setStatus("ACTIVE");

        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(workoutPlanRepository.findAllByUserIdAndStatusIgnoreCase(1L, "ACTIVE"))
                .thenReturn(List.of(previousActive));
        when(workoutPlanRepository.save(any(WorkoutPlan.class))).thenAnswer(invocation -> {
            WorkoutPlan plan = invocation.getArgument(0);
            plan.setId(10L);
            for (int i = 0; i < plan.getWorkoutDays().size(); i++) {
                plan.getWorkoutDays().get(i).setId(100L + i);
            }
            return plan;
        });

        List<WorkoutDayRequest> days = List.of(
                new WorkoutDayRequest(7, DayType.REST, "Sunday rest"),
                new WorkoutDayRequest(1, DayType.TRAINING, "Push"),
                new WorkoutDayRequest(2, DayType.TRAINING, "Pull"),
                new WorkoutDayRequest(3, DayType.TRAINING, "Legs"),
                new WorkoutDayRequest(4, DayType.REST, null),
                new WorkoutDayRequest(5, DayType.TRAINING, "Upper"),
                new WorkoutDayRequest(6, DayType.TRAINING, "Lower"));

        CreateWorkoutPlanRequest request = new CreateWorkoutPlanRequest(
                "  Weekly Split  ",
                "  Strength and hypertrophy ",
                LocalDate.of(2026, 12, 14),
                null,
                days);

        WorkoutPlanResponse response = workoutPlanService.createWorkoutPlan(1L, request);

        assertThat(previousActive.getStatus()).isEqualTo("INACTIVE");
        assertThat(response.id()).isEqualTo(10L);
        assertThat(response.name()).isEqualTo("Weekly Split");
        assertThat(response.status()).isEqualTo("ACTIVE");
        assertThat(response.workoutDays()).hasSize(7);
        assertThat(response.workoutDays())
                .extracting(d -> d.dayOfWeek())
                .containsExactly(1, 2, 3, 4, 5, 6, 7);
    }

    @Test
    void activateWorkoutPlan_deactivatesOthersAndActivatesTarget() {
        WorkoutPlan oldActive = new WorkoutPlan();
        oldActive.setId(5L);
        oldActive.setStatus("ACTIVE");

        WorkoutPlan target = new WorkoutPlan();
        target.setId(8L);
        target.setName("PPL");
        target.setStatus("INACTIVE");

        when(workoutPlanRepository.findByIdAndUserId(8L, 1L)).thenReturn(Optional.of(target));
        when(workoutPlanRepository.findAllByUserIdAndStatusIgnoreCase(1L, "ACTIVE"))
                .thenReturn(List.of(oldActive));
        when(workoutPlanRepository.save(any(WorkoutPlan.class))).thenAnswer(i -> i.getArgument(0));

        WorkoutPlanResponse response = workoutPlanService.activateWorkoutPlan(1L, 8L);

        assertThat(oldActive.getStatus()).isEqualTo("INACTIVE");
        assertThat(response.status()).isEqualTo("ACTIVE");
        assertThat(response.id()).isEqualTo(8L);
    }

    @Test
    void deactivateWorkoutPlan_setsStatusInactive() {
        WorkoutPlan target = new WorkoutPlan();
        target.setId(8L);
        target.setName("PPL");
        target.setStatus("ACTIVE");

        when(workoutPlanRepository.findByIdAndUserId(8L, 1L)).thenReturn(Optional.of(target));
        when(workoutPlanRepository.save(any(WorkoutPlan.class))).thenAnswer(i -> i.getArgument(0));

        WorkoutPlanResponse response = workoutPlanService.deactivateWorkoutPlan(1L, 8L);

        assertThat(response.status()).isEqualTo("INACTIVE");
        assertThat(response.id()).isEqualTo(8L);
    }

    @Test
    void createWorkoutPlan_throwsIllegalArgument_whenDuplicateDayOfWeek() {
        User user = new User();
        user.setId(1L);
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        List<WorkoutDayRequest> duplicateDays = IntStream.of(1, 1, 3, 4, 5, 6, 7)
                .mapToObj(d -> new WorkoutDayRequest(d, DayType.TRAINING, null))
                .toList();

        CreateWorkoutPlanRequest request = new CreateWorkoutPlanRequest(
                "Plan", null, null, "ACTIVE", duplicateDays);

        assertThatThrownBy(() -> workoutPlanService.createWorkoutPlan(1L, request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Duplicate dayOfWeek");
        verify(workoutPlanRepository, never()).save(any());
    }

    @Test
    void getWorkoutPlanById_throwsNotFound_whenNotOwnedOrMissing() {
        when(workoutPlanRepository.findByIdAndUserId(99L, 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> workoutPlanService.getWorkoutPlanById(1L, 99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
