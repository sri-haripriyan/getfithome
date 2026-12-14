package io.github.getfithome.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.IntStream;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import io.github.getfithome.config.SecurityConfig;
import io.github.getfithome.dto.workout.WorkoutDayResponse;
import io.github.getfithome.dto.workout.WorkoutPlanResponse;
import io.github.getfithome.entity.User;
import io.github.getfithome.enums.DayType;
import io.github.getfithome.exception.GlobalExceptionHandler;
import io.github.getfithome.exception.ResourceNotFoundException;
import io.github.getfithome.repository.UserAuthProviderRepository;
import io.github.getfithome.repository.UserRepository;
import io.github.getfithome.security.AuthCookieService;
import io.github.getfithome.security.CustomOAuthUserService;
import io.github.getfithome.security.JwtAuthenticationFilter;
import io.github.getfithome.security.JwtService;
import io.github.getfithome.security.OAuthFailureHandler;
import io.github.getfithome.security.OAuthSuccessHandler;
import io.github.getfithome.service.WorkoutPlanService;
import jakarta.servlet.http.Cookie;

@WebMvcTest(WorkoutPlanController.class)
@Import({
        SecurityConfig.class,
        GlobalExceptionHandler.class,
        AuthCookieService.class,
        JwtService.class,
        JwtAuthenticationFilter.class,
        OAuthSuccessHandler.class,
        OAuthFailureHandler.class
})
@TestPropertySource(properties = {
        "app.some=test",
        "app.jwt.secret=Z2V0Zml0aG9tZS10ZXN0LXNlY3JldC1rZXktYXQtbGVhc3QtMzItYnl0ZXMh",
        "app.jwt.expiration-ms=900000",
        "app.cookie.secure=false",
        "app.frontend-url=http://localhost:5173"
})
class WorkoutPlanControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private WorkoutPlanService workoutPlanService;

    @MockitoBean
    private CustomOAuthUserService customOAuthUserService;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private UserAuthProviderRepository userAuthProviderRepository;

    @MockitoBean
    private ClientRegistrationRepository clientRegistrationRepository;

    private Cookie authCookie;

    @BeforeEach
    void setUp() {
        User user = new User();
        user.setId(1L);
        user.setEmail("fit@example.com");
        user.setUsername("Fit User");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        authCookie = new Cookie("ACCESS_TOKEN", jwtService.generateToken(1L));
    }

    @Test
    void createWorkoutPlan_requiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/workout-plans"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createWorkoutPlan_returns201WithSevenDays_whenValid() throws Exception {
        List<WorkoutDayResponse> days = IntStream.rangeClosed(1, 7)
                .mapToObj(i -> new WorkoutDayResponse(100L + i, i, i == 7 ? DayType.REST : DayType.TRAINING, null, List.of()))
                .toList();

        when(workoutPlanService.createWorkoutPlan(eq(1L), any()))
                .thenReturn(new WorkoutPlanResponse(10L, "PPL", "6-day split", LocalDate.of(2026, 12, 14), "ACTIVE", days));

        mockMvc.perform(post("/api/workout-plans")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name": "PPL",
                          "description": "6-day split",
                          "startDate": "2026-12-14",
                          "status": "ACTIVE",
                          "workoutDays": [
                            { "dayOfWeek": 1, "dayType": "TRAINING", "notes": "Push" },
                            { "dayOfWeek": 2, "dayType": "TRAINING", "notes": "Pull" },
                            { "dayOfWeek": 3, "dayType": "TRAINING", "notes": "Legs" },
                            { "dayOfWeek": 4, "dayType": "TRAINING", "notes": "Push" },
                            { "dayOfWeek": 5, "dayType": "TRAINING", "notes": "Pull" },
                            { "dayOfWeek": 6, "dayType": "TRAINING", "notes": "Legs" },
                            { "dayOfWeek": 7, "dayType": "REST", "notes": "Rest" }
                          ]
                        }
                        """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/api/workout-plans/10"))
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.status").value(201))
                .andExpect(jsonPath("$.data.id").value(10))
                .andExpect(jsonPath("$.data.workoutDays.length()").value(7));
    }

    @Test
    void createWorkoutPlan_returns400_whenDaysCountNotSeven() throws Exception {
        mockMvc.perform(post("/api/workout-plans")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name": "Invalid Plan",
                          "workoutDays": [
                            { "dayOfWeek": 1, "dayType": "TRAINING" }
                          ]
                        }
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.workoutDays").value("Workout plan must include exactly 7 workout days"));
    }

    @Test
    void getWorkoutPlanById_returns404_whenMissing() throws Exception {
        when(workoutPlanService.getWorkoutPlanById(1L, 99L))
                .thenThrow(new ResourceNotFoundException("Workout plan not found with id: 99"));

        mockMvc.perform(get("/api/workout-plans/99").cookie(authCookie))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void getActiveWorkoutPlan_andActivateWorkoutPlan_return200() throws Exception {
        WorkoutPlanResponse active = new WorkoutPlanResponse(
                10L, "PPL", "6-day split", LocalDate.of(2026, 12, 14), "ACTIVE", List.of());

        when(workoutPlanService.getActiveWorkoutPlan(1L)).thenReturn(active);
        mockMvc.perform(get("/api/workout-plans/active").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(10))
                .andExpect(jsonPath("$.data.status").value("ACTIVE"));

        when(workoutPlanService.activateWorkoutPlan(1L, 12L)).thenReturn(
                new WorkoutPlanResponse(12L, "Upper Lower", null, null, "ACTIVE", List.of()));
        mockMvc.perform(patch("/api/workout-plans/12/activate").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(12))
                .andExpect(jsonPath("$.data.status").value("ACTIVE"));

        when(workoutPlanService.deactivateWorkoutPlan(1L, 12L)).thenReturn(
                new WorkoutPlanResponse(12L, "Upper Lower", null, null, "INACTIVE", List.of()));
        mockMvc.perform(patch("/api/workout-plans/12/deactivate").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.id").value(12))
                .andExpect(jsonPath("$.data.status").value("INACTIVE"));
    }
}
