package io.github.getfithome.dto.workout;

import io.github.getfithome.entity.WorkoutExercise;

public record WorkoutExerciseResponse(
        Long id,
        Long workoutDayId,
        Long exerciseId,
        String exerciseName,
        String muscleGroup,
        String equipment,
        String position,
        Integer targetSets,
        Integer targetReps,
        Integer restSeconds) {

    public static WorkoutExerciseResponse from(WorkoutExercise we) {
        return new WorkoutExerciseResponse(
                we.getId(),
                we.getWorkoutDay().getId(),
                we.getExercise().getId(),
                we.getExercise().getName(),
                we.getExercise().getMuscleGroup(),
                we.getExercise().getEquipment(),
                we.getPosition(),
                we.getTargetSets(),
                we.getTargetReps(),
                we.getRestSeconds());
    }
}
