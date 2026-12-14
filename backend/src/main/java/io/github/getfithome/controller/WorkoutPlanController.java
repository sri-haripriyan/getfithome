package io.github.getfithome.controller;

import java.net.URI;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import io.github.getfithome.dto.response.ApiResponse;
import io.github.getfithome.dto.workout.CreateWorkoutPlanRequest;
import io.github.getfithome.dto.workout.WorkoutPlanResponse;
import io.github.getfithome.security.AuthenticatedUser;
import io.github.getfithome.service.WorkoutPlanService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/workout-plans")
@RequiredArgsConstructor
@Validated
public class WorkoutPlanController {

    private final WorkoutPlanService workoutPlanService;

    @PostMapping
    public ResponseEntity<ApiResponse<WorkoutPlanResponse>> createWorkoutPlan(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody CreateWorkoutPlanRequest request) {
        WorkoutPlanResponse created = workoutPlanService.createWorkoutPlan(currentUser.id(), request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location)
                .body(ApiResponse.success(HttpStatus.CREATED, "Workout plan created successfully", created));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<WorkoutPlanResponse>>> getWorkoutPlans(
            @AuthenticationPrincipal AuthenticatedUser currentUser) {
        List<WorkoutPlanResponse> plans = workoutPlanService.getWorkoutPlans(currentUser.id());
        return ResponseEntity.ok(ApiResponse.success("Workout plans retrieved successfully", plans));
    }

    @GetMapping("/active")
    public ResponseEntity<ApiResponse<WorkoutPlanResponse>> getActiveWorkoutPlan(
            @AuthenticationPrincipal AuthenticatedUser currentUser) {
        WorkoutPlanResponse activePlan = workoutPlanService.getActiveWorkoutPlan(currentUser.id());
        return ResponseEntity.ok(ApiResponse.success("Active workout plan retrieved", activePlan));
    }

    @PatchMapping("/{planId}/activate")
    public ResponseEntity<ApiResponse<WorkoutPlanResponse>> activateWorkoutPlan(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable @Positive(message = "Workout plan id must be a positive number") Long planId) {
        WorkoutPlanResponse activated = workoutPlanService.activateWorkoutPlan(currentUser.id(), planId);
        return ResponseEntity.ok(ApiResponse.success("Workout plan activated successfully", activated));
    }

    @PatchMapping("/{planId}/deactivate")
    public ResponseEntity<ApiResponse<WorkoutPlanResponse>> deactivateWorkoutPlan(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable @Positive(message = "Workout plan id must be a positive number") Long planId) {
        WorkoutPlanResponse deactivated = workoutPlanService.deactivateWorkoutPlan(currentUser.id(), planId);
        return ResponseEntity.ok(ApiResponse.success("Workout plan inactivated successfully", deactivated));
    }

    @GetMapping("/{planId}")
    public ResponseEntity<ApiResponse<WorkoutPlanResponse>> getWorkoutPlanById(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable @Positive(message = "Workout plan id must be a positive number") Long planId) {
        WorkoutPlanResponse plan = workoutPlanService.getWorkoutPlanById(currentUser.id(), planId);
        return ResponseEntity.ok(ApiResponse.success("Workout plan retrieved successfully", plan));
    }
}
