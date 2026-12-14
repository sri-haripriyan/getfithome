package io.github.getfithome.service.impl;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import io.github.getfithome.dto.workout.CreateWorkoutPlanRequest;
import io.github.getfithome.dto.workout.WorkoutDayRequest;
import io.github.getfithome.dto.workout.WorkoutPlanResponse;
import io.github.getfithome.entity.User;
import io.github.getfithome.entity.WorkoutDay;
import io.github.getfithome.entity.WorkoutPlan;
import io.github.getfithome.exception.ResourceNotFoundException;
import io.github.getfithome.repository.UserRepository;
import io.github.getfithome.repository.WorkoutPlanRepository;
import io.github.getfithome.service.WorkoutPlanService;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class WorkoutPlanServiceImpl implements WorkoutPlanService {

    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String STATUS_INACTIVE = "INACTIVE";

    private final WorkoutPlanRepository workoutPlanRepository;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public WorkoutPlanResponse createWorkoutPlan(Long userId, CreateWorkoutPlanRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Request body is required");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        validateSevenUniqueDays(request.workoutDays());

        String normalizedStatus = normalizeOptional(request.status());
        String effectiveStatus = normalizedStatus != null
                ? normalizedStatus.toUpperCase(Locale.ROOT)
                : STATUS_ACTIVE;

        if (STATUS_ACTIVE.equals(effectiveStatus)) {
            deactivateOtherActivePlans(userId, null);
        }

        WorkoutPlan plan = new WorkoutPlan();
        plan.setUser(user);
        plan.setName(normalizeRequired(request.name(), "Workout plan name is required"));
        plan.setDescription(normalizeOptional(request.description()));
        plan.setStartDate(request.startDate());
        plan.setStatus(effectiveStatus);

        for (WorkoutDayRequest dayReq : request.workoutDays()) {
            WorkoutDay day = new WorkoutDay();
            day.setWorkoutPlan(plan);
            day.setDayOfWeek(dayReq.dayOfWeek());
            day.setDayType(dayReq.dayType());
            day.setNotes(normalizeOptional(dayReq.notes()));
            plan.getWorkoutDays().add(day);
        }

        WorkoutPlan saved = workoutPlanRepository.save(plan);
        return WorkoutPlanResponse.from(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<WorkoutPlanResponse> getWorkoutPlans(Long userId) {
        return workoutPlanRepository.findAllByUserIdOrderByIdDesc(userId).stream()
                .map(WorkoutPlanResponse::from)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public WorkoutPlanResponse getActiveWorkoutPlan(Long userId) {
        return workoutPlanRepository
                .findFirstByUserIdAndStatusIgnoreCaseOrderByUpdatedAtDescIdDesc(userId, STATUS_ACTIVE)
                .map(WorkoutPlanResponse::from)
                .orElse(null);
    }

    @Override
    @Transactional
    public WorkoutPlanResponse activateWorkoutPlan(Long userId, Long planId) {
        WorkoutPlan target = workoutPlanRepository.findByIdAndUserId(planId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Workout plan not found with id: " + planId));

        deactivateOtherActivePlans(userId, planId);

        target.setStatus(STATUS_ACTIVE);
        target.setUpdatedAt(LocalDateTime.now());
        WorkoutPlan saved = workoutPlanRepository.save(target);
        return WorkoutPlanResponse.from(saved);
    }

    @Override
    @Transactional
    public WorkoutPlanResponse deactivateWorkoutPlan(Long userId, Long planId) {
        WorkoutPlan target = workoutPlanRepository.findByIdAndUserId(planId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Workout plan not found with id: " + planId));

        target.setStatus(STATUS_INACTIVE);
        target.setUpdatedAt(LocalDateTime.now());
        WorkoutPlan saved = workoutPlanRepository.save(target);
        return WorkoutPlanResponse.from(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public WorkoutPlanResponse getWorkoutPlanById(Long userId, Long planId) {
        WorkoutPlan plan = workoutPlanRepository.findByIdAndUserId(planId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Workout plan not found with id: " + planId));
        return WorkoutPlanResponse.from(plan);
    }

    private void deactivateOtherActivePlans(Long userId, Long excludePlanId) {
        List<WorkoutPlan> activePlans = workoutPlanRepository
                .findAllByUserIdAndStatusIgnoreCase(userId, STATUS_ACTIVE);

        for (WorkoutPlan existing : activePlans) {
            if (excludePlanId == null || !excludePlanId.equals(existing.getId())) {
                existing.setStatus(STATUS_INACTIVE);
                existing.setUpdatedAt(LocalDateTime.now());
            }
        }
        if (!activePlans.isEmpty()) {
            workoutPlanRepository.saveAll(activePlans);
        }
    }

    private void validateSevenUniqueDays(List<WorkoutDayRequest> days) {
        if (days == null || days.size() != 7) {
            throw new IllegalArgumentException("Workout plan must include exactly 7 workout days");
        }

        Set<Integer> seenDays = new HashSet<>();
        for (WorkoutDayRequest day : days) {
            if (day.dayOfWeek() == null || day.dayOfWeek() < 1 || day.dayOfWeek() > 7) {
                throw new IllegalArgumentException("Day of week must be between 1 and 7");
            }
            if (!seenDays.add(day.dayOfWeek())) {
                throw new IllegalArgumentException(
                        "Duplicate dayOfWeek " + day.dayOfWeek() + ": days must cover 1 through 7 without duplicates");
            }
        }
    }

    private String normalizeRequired(String value, String errorMessage) {
        String normalized = normalizeOptional(value);
        if (normalized == null) {
            throw new IllegalArgumentException(errorMessage);
        }
        return normalized;
    }

    private String normalizeOptional(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
