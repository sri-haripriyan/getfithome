package io.github.getfithome.dto.exercise;

import io.github.getfithome.entity.Exercise;

public record CreateExerciseResponse(
        Long id,
        String name,
        String muscleGroup,
        String equipment,
        String instructions) {

    public static CreateExerciseResponse from(Exercise exercise) {
        return new CreateExerciseResponse(
                exercise.getId(),
                exercise.getName(),
                exercise.getMuscleGroup(),
                exercise.getEquipment(),
                exercise.getInstructions());
    }
}
