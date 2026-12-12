package io.github.getfithome.dto.workout;

import java.util.List;

import io.github.getfithome.entity.MuscleGroup;
import io.github.getfithome.entity.WorkoutExercise;

public record WorkoutExerciseResponse(
        Long id,
        Long workoutDayId,
        Long exerciseId,
        String exerciseName,
        List<String> muscleGroups,
        String equipment,
        String instructions,
        String position,
        Integer targetSets,
        Integer targetReps,
        Integer restSeconds) {

    public static WorkoutExerciseResponse from(WorkoutExercise we) {
        List<String> groups = we.getExercise().getMuscleGroups().stream()
                .map(MuscleGroup::getName)
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .toList();

        return new WorkoutExerciseResponse(
                we.getId(),
                we.getWorkoutDay().getId(),
                we.getExercise().getId(),
                we.getExercise().getName(),
                groups,
                we.getExercise().getEquipment(),
                we.getExercise().getInstructions(),
                we.getPosition(),
                we.getTargetSets(),
                we.getTargetReps(),
                we.getRestSeconds());
    }
}
