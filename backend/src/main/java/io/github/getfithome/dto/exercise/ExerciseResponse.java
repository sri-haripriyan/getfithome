package io.github.getfithome.dto.exercise;

import io.github.getfithome.entity.Exercise;

public record ExerciseResponse(
        Long id,
        String name,
        String muscleGroup,
        String equipment,
        String instructions) {

    public static ExerciseResponse from(Exercise exercise) {
        return new ExerciseResponse(
                exercise.getId(),
                exercise.getName(),
                exercise.getMuscleGroup(),
                exercise.getEquipment(),
                exercise.getInstructions());
    }
}
