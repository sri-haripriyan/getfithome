package io.github.getfithome.controller;

import java.net.URI;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import io.github.getfithome.dto.response.ApiResponse;
import io.github.getfithome.dto.workout.CreateWorkoutExerciseRequest;
import io.github.getfithome.dto.workout.UpdateWorkoutExerciseRequest;
import io.github.getfithome.dto.workout.WorkoutExerciseResponse;
import io.github.getfithome.security.AuthenticatedUser;
import io.github.getfithome.service.WorkoutExerciseService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/workout-days/{workoutDayId}/exercises")
@RequiredArgsConstructor
@Validated
public class WorkoutExerciseController {

    private final WorkoutExerciseService workoutExerciseService;

    @PostMapping
    public ResponseEntity<ApiResponse<WorkoutExerciseResponse>> addExerciseToWorkoutDay(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable @Positive(message = "Workout day id must be a positive number") Long workoutDayId,
            @Valid @RequestBody CreateWorkoutExerciseRequest request) {
        WorkoutExerciseResponse created = workoutExerciseService.addExerciseToWorkoutDay(
                currentUser.id(),
                workoutDayId,
                request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location)
                .body(ApiResponse.success(
                        HttpStatus.CREATED,
                        "Exercise added to workout day successfully",
                        created));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<WorkoutExerciseResponse>>> getExercisesForWorkoutDay(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable @Positive(message = "Workout day id must be a positive number") Long workoutDayId) {
        List<WorkoutExerciseResponse> exercises = workoutExerciseService.getExercisesForWorkoutDay(
                currentUser.id(),
                workoutDayId);
        return ResponseEntity.ok(ApiResponse.success("Workout exercises retrieved successfully", exercises));
    }

    @PutMapping("/{workoutExerciseId}")
    public ResponseEntity<ApiResponse<WorkoutExerciseResponse>> updateWorkoutExercise(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable @Positive(message = "Workout day id must be a positive number") Long workoutDayId,
            @PathVariable @Positive(message = "Workout exercise id must be a positive number") Long workoutExerciseId,
            @Valid @RequestBody UpdateWorkoutExerciseRequest request) {
        WorkoutExerciseResponse updated = workoutExerciseService.updateWorkoutExercise(
                currentUser.id(),
                workoutDayId,
                workoutExerciseId,
                request);
        return ResponseEntity.ok(ApiResponse.success("Workout exercise updated successfully", updated));
    }

    @DeleteMapping("/{workoutExerciseId}")
    public ResponseEntity<ApiResponse<Void>> deleteWorkoutExercise(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable @Positive(message = "Workout day id must be a positive number") Long workoutDayId,
            @PathVariable @Positive(message = "Workout exercise id must be a positive number") Long workoutExerciseId) {
        workoutExerciseService.deleteWorkoutExercise(currentUser.id(), workoutDayId, workoutExerciseId);
        return ResponseEntity.ok(ApiResponse.success("Workout exercise removed from workout day successfully"));
    }
}
