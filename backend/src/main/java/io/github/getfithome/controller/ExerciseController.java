package io.github.getfithome.controller;

import java.net.URI;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import io.github.getfithome.dto.exercise.CreateExerciseRequest;
import io.github.getfithome.dto.exercise.CreateExerciseResponse;
import io.github.getfithome.dto.exercise.ExerciseResponse;
import io.github.getfithome.dto.exercise.UpdateExerciseRequest;
import io.github.getfithome.dto.response.ApiResponse;
import io.github.getfithome.service.ExerciseService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/exercises")
@RequiredArgsConstructor
@Validated
public class ExerciseController {

    private final ExerciseService exerciseService;

    @PostMapping
    public ResponseEntity<ApiResponse<CreateExerciseResponse>> createExercise(
            @Valid @RequestBody CreateExerciseRequest request) {
        CreateExerciseResponse created = exerciseService.createExercise(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location)
                .body(ApiResponse.success(HttpStatus.CREATED, "Exercise created successfully", created));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ExerciseResponse>>> getAllExercises(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String muscleGroup,
            @RequestParam(required = false) String equipment) {
        List<ExerciseResponse> exercises = exerciseService.getAllExercises(search, muscleGroup, equipment);
        return ResponseEntity.ok(ApiResponse.success("Exercises retrieved successfully", exercises));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ExerciseResponse>> getExerciseById(
            @PathVariable @Positive(message = "Exercise id must be a positive number") Long id) {
        ExerciseResponse exercise = exerciseService.getExerciseById(id);
        return ResponseEntity.ok(ApiResponse.success("Exercise retrieved successfully", exercise));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ExerciseResponse>> updateExercise(
            @PathVariable @Positive(message = "Exercise id must be a positive number") Long id,
            @Valid @RequestBody UpdateExerciseRequest request) {
        ExerciseResponse updated = exerciseService.updateExercise(id, request);
        return ResponseEntity.ok(ApiResponse.success("Exercise updated successfully", updated));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteExercise(
            @PathVariable @Positive(message = "Exercise id must be a positive number") Long id) {
        exerciseService.deleteExercise(id);
        return ResponseEntity.ok(ApiResponse.success("Exercise deleted successfully"));
    }
}
