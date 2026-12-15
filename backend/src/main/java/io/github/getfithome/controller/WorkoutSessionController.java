package io.github.getfithome.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import io.github.getfithome.dto.response.ApiResponse;
import io.github.getfithome.dto.workout.CreateWorkoutSessionRequest;
import io.github.getfithome.dto.workout.SyncWorkoutSessionsRequest;
import io.github.getfithome.dto.workout.WorkoutSessionResponse;
import io.github.getfithome.security.AuthenticatedUser;
import io.github.getfithome.service.WorkoutSessionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/workout-sessions")
@RequiredArgsConstructor
@Validated
public class WorkoutSessionController {

    private final WorkoutSessionService workoutSessionService;

    @PostMapping
    public ResponseEntity<ApiResponse<WorkoutSessionResponse>> syncSession(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody CreateWorkoutSessionRequest request) {
        WorkoutSessionResponse saved = workoutSessionService.syncSession(currentUser.id(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(HttpStatus.CREATED, "Workout session saved successfully", saved));
    }

    @PostMapping("/sync")
    public ResponseEntity<ApiResponse<List<WorkoutSessionResponse>>> syncSessions(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody SyncWorkoutSessionsRequest request) {
        List<WorkoutSessionResponse> synced = workoutSessionService.syncSessions(currentUser.id(), request.sessions());
        return ResponseEntity.ok(ApiResponse.success("Workout sessions synced successfully", synced));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<WorkoutSessionResponse>>> getSessions(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        List<WorkoutSessionResponse> sessions = workoutSessionService.getSessions(currentUser.id(), date);
        return ResponseEntity.ok(ApiResponse.success("Workout sessions retrieved successfully", sessions));
    }
}
