package io.github.getfithome.dto.exercise;

import java.util.List;

import io.github.getfithome.entity.Exercise;
import io.github.getfithome.entity.MuscleGroup;

public record CreateExerciseResponse(
        Long id,
        String name,
        List<String> muscleGroups,
        String equipment,
        String instructions) {

    public static CreateExerciseResponse from(Exercise exercise) {
        List<String> groups = exercise.getMuscleGroups().stream()
                .map(MuscleGroup::getName)
                .sorted(String.CASE_INSENSITIVE_ORDER)
                .toList();

        return new CreateExerciseResponse(
                exercise.getId(),
                exercise.getName(),
                groups,
                exercise.getEquipment(),
                exercise.getInstructions());
    }
}
