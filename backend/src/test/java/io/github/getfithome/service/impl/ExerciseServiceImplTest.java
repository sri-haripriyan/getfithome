package io.github.getfithome.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import io.github.getfithome.dto.exercise.CreateExerciseRequest;
import io.github.getfithome.dto.exercise.CreateExerciseResponse;
import io.github.getfithome.dto.exercise.ExerciseResponse;
import io.github.getfithome.dto.exercise.UpdateExerciseRequest;
import io.github.getfithome.entity.Exercise;
import io.github.getfithome.entity.MuscleGroup;
import io.github.getfithome.exception.ResourceConflictException;
import io.github.getfithome.exception.ResourceNotFoundException;
import io.github.getfithome.repository.ExerciseRepository;
import io.github.getfithome.repository.MuscleGroupRepository;

@ExtendWith(MockitoExtension.class)
class ExerciseServiceImplTest {

    @Mock
    private ExerciseRepository exerciseRepository;

    @Mock
    private MuscleGroupRepository muscleGroupRepository;

    @InjectMocks
    private ExerciseServiceImpl exerciseService;

    @Test
    void createExercise_normalizesMultipleMuscleGroupsAndSaves() {
        CreateExerciseRequest request = new CreateExerciseRequest(
                "  Push Up  ",
                List.of(" Chest ", "chest", "Arms", "Shoulders"),
                "   ",
                "  Keep core tight  ");

        MuscleGroup chest = new MuscleGroup();
        chest.setId(1L);
        chest.setName("Chest");

        when(exerciseRepository.existsByNameIgnoreCase("Push Up")).thenReturn(false);
        when(muscleGroupRepository.findByNameIgnoreCase("Chest")).thenReturn(Optional.of(chest));
        when(muscleGroupRepository.findByNameIgnoreCase("Arms")).thenReturn(Optional.empty());
        when(muscleGroupRepository.findByNameIgnoreCase("Shoulders")).thenReturn(Optional.empty());
        when(muscleGroupRepository.save(any(MuscleGroup.class))).thenAnswer(invocation -> {
            MuscleGroup mg = invocation.getArgument(0);
            mg.setId(mg.getName().equals("Arms") ? 2L : 3L);
            return mg;
        });
        when(exerciseRepository.save(any(Exercise.class))).thenAnswer(invocation -> {
            Exercise saved = invocation.getArgument(0);
            saved.setId(1L);
            return saved;
        });

        CreateExerciseResponse response = exerciseService.createExercise(request);

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.name()).isEqualTo("Push Up");
        assertThat(response.muscleGroups()).containsExactly("Arms", "Chest", "Shoulders");
        assertThat(response.equipment()).isNull();
        assertThat(response.instructions()).isEqualTo("Keep core tight");
    }

    @Test
    void createExercise_throwsConflict_whenNameExists() {
        CreateExerciseRequest request = new CreateExerciseRequest(
                "Squat",
                List.of("Legs", "Glutes"),
                "Bodyweight",
                null);
        when(exerciseRepository.existsByNameIgnoreCase("Squat")).thenReturn(true);

        assertThatThrownBy(() -> exerciseService.createExercise(request))
                .isInstanceOf(ResourceConflictException.class);
        verify(exerciseRepository, never()).save(any());
    }

    @Test
    @SuppressWarnings("unchecked")
    void getAllExercises_returnsMappedList() {
        MuscleGroup core = new MuscleGroup();
        core.setId(1L);
        core.setName("Core");

        Exercise ex = new Exercise();
        ex.setId(2L);
        ex.setName("Plank");
        ex.setMuscleGroups(Set.of(core));
        when(exerciseRepository.findAll(any(Specification.class), eq(Sort.by(Sort.Direction.ASC, "name"))))
                .thenReturn(List.of(ex));

        List<ExerciseResponse> results = exerciseService.getAllExercises(" plank ", " Core ", "  ");

        assertThat(results).hasSize(1);
        assertThat(results.get(0).name()).isEqualTo("Plank");
        assertThat(results.get(0).muscleGroups()).containsExactly("Core");
    }

    @Test
    void getExerciseById_throwsNotFound_whenMissing() {
        when(exerciseRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> exerciseService.getExerciseById(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void updateExercise_updatesFieldsAndMuscleGroups_whenValid() {
        Exercise existing = new Exercise();
        existing.setId(3L);
        existing.setName("Bench Press");

        MuscleGroup chest = new MuscleGroup();
        chest.setId(1L);
        chest.setName("Chest");

        when(exerciseRepository.findById(3L)).thenReturn(Optional.of(existing));
        when(exerciseRepository.existsByNameIgnoreCaseAndIdNot("Incline Bench Press", 3L)).thenReturn(false);
        when(muscleGroupRepository.findByNameIgnoreCase("Chest")).thenReturn(Optional.of(chest));
        when(exerciseRepository.save(any(Exercise.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UpdateExerciseRequest request = new UpdateExerciseRequest(
                "Incline Bench Press",
                List.of("Chest"),
                "Barbell",
                "Lower bar to upper chest");

        ExerciseResponse response = exerciseService.updateExercise(3L, request);

        assertThat(response.id()).isEqualTo(3L);
        assertThat(response.name()).isEqualTo("Incline Bench Press");
        assertThat(response.muscleGroups()).containsExactly("Chest");
        assertThat(response.equipment()).isEqualTo("Barbell");
    }

    @Test
    void deleteExercise_throwsConflict_whenReferenced() {
        Exercise existing = new Exercise();
        existing.setId(4L);
        existing.setName("Barbell Squat");
        when(exerciseRepository.findById(4L)).thenReturn(Optional.of(existing));
        when(exerciseRepository.isReferencedByWorkoutExercise(4L)).thenReturn(true);

        assertThatThrownBy(() -> exerciseService.deleteExercise(4L))
                .isInstanceOf(ResourceConflictException.class)
                .hasMessage("Cannot delete exercise \"Barbell Squat\" because it is used in workouts or sessions");
        verify(exerciseRepository, never()).delete(any(Exercise.class));
    }

    @Test
    void deleteExercise_deletes_whenUnreferenced() {
        Exercise existing = new Exercise();
        existing.setId(5L);
        when(exerciseRepository.findById(5L)).thenReturn(Optional.of(existing));
        when(exerciseRepository.isReferencedByWorkoutExercise(5L)).thenReturn(false);
        when(exerciseRepository.isReferencedBySessionExercise(5L)).thenReturn(false);

        exerciseService.deleteExercise(5L);

        verify(exerciseRepository).delete(existing);
    }
}
