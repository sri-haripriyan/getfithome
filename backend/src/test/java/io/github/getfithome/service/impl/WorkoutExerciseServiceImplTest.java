package io.github.getfithome.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import io.github.getfithome.dto.workout.CreateWorkoutExerciseRequest;
import io.github.getfithome.dto.workout.UpdateWorkoutExerciseRequest;
import io.github.getfithome.dto.workout.WorkoutExerciseResponse;
import io.github.getfithome.entity.Exercise;
import io.github.getfithome.entity.MuscleGroup;
import io.github.getfithome.entity.WorkoutDay;
import io.github.getfithome.entity.WorkoutExercise;
import io.github.getfithome.enums.DayType;
import io.github.getfithome.exception.ResourceConflictException;
import io.github.getfithome.exception.ResourceNotFoundException;
import io.github.getfithome.repository.ExerciseRepository;
import io.github.getfithome.repository.WorkoutDayRepository;
import io.github.getfithome.repository.WorkoutExerciseRepository;

@ExtendWith(MockitoExtension.class)
class WorkoutExerciseServiceImplTest {

    @Mock
    private WorkoutDayRepository workoutDayRepository;

    @Mock
    private ExerciseRepository exerciseRepository;

    @Mock
    private WorkoutExerciseRepository workoutExerciseRepository;

    @InjectMocks
    private WorkoutExerciseServiceImpl workoutExerciseService;

    @Test
    void addExerciseToWorkoutDay_savesAndReturnsResponse() {
        WorkoutDay day = new WorkoutDay();
        day.setId(10L);
        day.setDayType(DayType.TRAINING);

        MuscleGroup legs = new MuscleGroup();
        legs.setId(1L);
        legs.setName("Legs");

        Exercise exercise = new Exercise();
        exercise.setId(5L);
        exercise.setName("Barbell Squat");
        exercise.setMuscleGroups(Set.of(legs));
        exercise.setEquipment("Barbell");

        when(workoutDayRepository.findByIdAndWorkoutPlanUserId(10L, 1L)).thenReturn(Optional.of(day));
        when(exerciseRepository.findById(5L)).thenReturn(Optional.of(exercise));
        when(workoutExerciseRepository.existsByWorkoutDayIdAndPositionIgnoreCase(10L, "1")).thenReturn(false);
        when(workoutExerciseRepository.save(any(WorkoutExercise.class))).thenAnswer(invocation -> {
            WorkoutExercise saved = invocation.getArgument(0);
            saved.setId(20L);
            return saved;
        });

        CreateWorkoutExerciseRequest request = new CreateWorkoutExerciseRequest(5L, " 1 ", 4, 8, 90);
        WorkoutExerciseResponse response = workoutExerciseService.addExerciseToWorkoutDay(1L, 10L, request);

        assertThat(response.id()).isEqualTo(20L);
        assertThat(response.workoutDayId()).isEqualTo(10L);
        assertThat(response.exerciseId()).isEqualTo(5L);
        assertThat(response.exerciseName()).isEqualTo("Barbell Squat");
        assertThat(response.position()).isEqualTo("1");
        assertThat(response.targetSets()).isEqualTo(4);
        assertThat(response.targetReps()).isEqualTo(8);
        assertThat(response.restSeconds()).isEqualTo(90);
    }

    @Test
    void addExerciseToWorkoutDay_throwsIllegalArgument_whenRestDay() {
        WorkoutDay restDay = new WorkoutDay();
        restDay.setId(11L);
        restDay.setDayType(DayType.REST);

        when(workoutDayRepository.findByIdAndWorkoutPlanUserId(11L, 1L)).thenReturn(Optional.of(restDay));

        CreateWorkoutExerciseRequest request = new CreateWorkoutExerciseRequest(5L, "1", 3, 10, 60);

        assertThatThrownBy(() -> workoutExerciseService.addExerciseToWorkoutDay(1L, 11L, request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("REST day");
        verify(workoutExerciseRepository, never()).save(any());
    }

    @Test
    void addExerciseToWorkoutDay_throwsConflict_whenPositionAlreadyTaken() {
        WorkoutDay day = new WorkoutDay();
        day.setId(10L);
        day.setDayType(DayType.TRAINING);

        Exercise exercise = new Exercise();
        exercise.setId(5L);

        when(workoutDayRepository.findByIdAndWorkoutPlanUserId(10L, 1L)).thenReturn(Optional.of(day));
        when(exerciseRepository.findById(5L)).thenReturn(Optional.of(exercise));
        when(workoutExerciseRepository.existsByWorkoutDayIdAndPositionIgnoreCase(10L, "A1")).thenReturn(true);

        CreateWorkoutExerciseRequest request = new CreateWorkoutExerciseRequest(5L, "A1", 3, 12, 60);

        assertThatThrownBy(() -> workoutExerciseService.addExerciseToWorkoutDay(1L, 10L, request))
                .isInstanceOf(ResourceConflictException.class);
    }

    @Test
    void updateWorkoutExercise_updatesFields() {
        WorkoutDay day = new WorkoutDay();
        day.setId(10L);
        day.setDayType(DayType.TRAINING);

        Exercise newExercise = new Exercise();
        newExercise.setId(6L);
        newExercise.setName("Front Squat");

        WorkoutExercise existing = new WorkoutExercise();
        existing.setId(20L);
        existing.setWorkoutDay(day);
        existing.setPosition("1");

        when(workoutDayRepository.findByIdAndWorkoutPlanUserId(10L, 1L)).thenReturn(Optional.of(day));
        when(workoutExerciseRepository.findByIdAndWorkoutDayIdAndWorkoutDayWorkoutPlanUserId(20L, 10L, 1L))
                .thenReturn(Optional.of(existing));
        when(exerciseRepository.findById(6L)).thenReturn(Optional.of(newExercise));
        when(workoutExerciseRepository.existsByWorkoutDayIdAndPositionIgnoreCaseAndIdNot(10L, "2", 20L))
                .thenReturn(false);
        when(workoutExerciseRepository.save(any(WorkoutExercise.class))).thenAnswer(i -> i.getArgument(0));

        WorkoutExerciseResponse response = workoutExerciseService.updateWorkoutExercise(
                1L, 10L, 20L, new UpdateWorkoutExerciseRequest(6L, "2", 5, 5, 120));

        assertThat(response.exerciseId()).isEqualTo(6L);
        assertThat(response.position()).isEqualTo("2");
        assertThat(response.targetSets()).isEqualTo(5);
    }

    @Test
    void deleteWorkoutExercise_throwsNotFound_whenMissing() {
        when(workoutExerciseRepository.findByIdAndWorkoutDayIdAndWorkoutDayWorkoutPlanUserId(99L, 10L, 1L))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> workoutExerciseService.deleteWorkoutExercise(1L, 10L, 99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deleteWorkoutExercise_throwsConflict_whenReferencedBySession() {
        WorkoutExercise existing = new WorkoutExercise();
        existing.setId(20L);

        when(workoutExerciseRepository.findByIdAndWorkoutDayIdAndWorkoutDayWorkoutPlanUserId(20L, 10L, 1L))
                .thenReturn(Optional.of(existing));
        when(workoutExerciseRepository.isReferencedBySessionExercise(20L)).thenReturn(true);

        assertThatThrownBy(() -> workoutExerciseService.deleteWorkoutExercise(1L, 10L, 20L))
                .isInstanceOf(ResourceConflictException.class);
    }
}
