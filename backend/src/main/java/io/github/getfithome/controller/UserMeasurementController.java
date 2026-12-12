package io.github.getfithome.controller;

import java.net.URI;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import io.github.getfithome.dto.profile.CreateUserMeasurementRequest;
import io.github.getfithome.dto.profile.UserMeasurementResponse;
import io.github.getfithome.dto.response.ApiResponse;
import io.github.getfithome.security.AuthenticatedUser;
import io.github.getfithome.service.UserMeasurementService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/measurements")
@RequiredArgsConstructor
public class UserMeasurementController {

    private final UserMeasurementService measurementService;

    @GetMapping("/latest")
    public ResponseEntity<ApiResponse<UserMeasurementResponse>> getLatestMeasurement(
            @AuthenticationPrincipal AuthenticatedUser currentUser) {
        UserMeasurementResponse latest = measurementService.getLatestMeasurement(currentUser.id());
        return ResponseEntity.ok(ApiResponse.success("Latest body measurement retrieved", latest));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserMeasurementResponse>>> getMeasurementHistory(
            @AuthenticationPrincipal AuthenticatedUser currentUser) {
        List<UserMeasurementResponse> history = measurementService.getMeasurementHistory(currentUser.id());
        return ResponseEntity.ok(ApiResponse.success("Body measurements retrieved", history));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserMeasurementResponse>> logMeasurement(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody CreateUserMeasurementRequest request) {
        UserMeasurementResponse created = measurementService.logMeasurement(currentUser.id(), request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location)
                .body(ApiResponse.success(HttpStatus.CREATED, "Body measurement logged", created));
    }
}
