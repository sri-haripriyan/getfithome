package io.github.getfithome.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Optional;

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
import io.github.getfithome.dto.workout.WorkoutExerciseResponse;
import io.github.getfithome.entity.User;
import io.github.getfithome.exception.GlobalExceptionHandler;
import io.github.getfithome.exception.ResourceConflictException;
import io.github.getfithome.repository.UserAuthProviderRepository;
import io.github.getfithome.repository.UserRepository;
import io.github.getfithome.security.AuthCookieService;
import io.github.getfithome.security.CustomOAuthUserService;
import io.github.getfithome.security.JwtAuthenticationFilter;
import io.github.getfithome.security.JwtService;
import io.github.getfithome.security.OAuthFailureHandler;
import io.github.getfithome.security.OAuthSuccessHandler;
import io.github.getfithome.service.WorkoutExerciseService;
import jakarta.servlet.http.Cookie;

@WebMvcTest(WorkoutExerciseController.class)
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
class WorkoutExerciseControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private WorkoutExerciseService workoutExerciseService;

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
    void addExerciseToWorkoutDay_returns201_whenValid() throws Exception {
        WorkoutExerciseResponse response = new WorkoutExerciseResponse(
                20L, 10L, 5L, "Squat", List.of("Glutes", "Legs"), "Barbell", "Keep back straight", "1", 4, 8, 90);
        when(workoutExerciseService.addExerciseToWorkoutDay(eq(1L), eq(10L), any())).thenReturn(response);

        mockMvc.perform(post("/api/workout-days/10/exercises")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "exerciseId": 5,
                          "position": "1",
                          "targetSets": 4,
                          "targetReps": 8,
                          "restSeconds": 90
                        }
                        """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/api/workout-days/10/exercises/20"))
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.status").value(201))
                .andExpect(jsonPath("$.data.exerciseId").value(5))
                .andExpect(jsonPath("$.data.position").value("1"));
    }

    @Test
    void addExerciseToWorkoutDay_returns400_whenFieldsInvalid() throws Exception {
        mockMvc.perform(post("/api/workout-days/10/exercises")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "exerciseId": 0,
                          "position": "  ",
                          "targetSets": 0,
                          "targetReps": 0,
                          "restSeconds": -5
                        }
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.exerciseId").value("Exercise id must be a positive number"))
                .andExpect(jsonPath("$.errors.position").value("Position is required"))
                .andExpect(jsonPath("$.errors.targetSets").value("Target sets must be at least 1"))
                .andExpect(jsonPath("$.errors.targetReps").value("Target reps must be at least 1"))
                .andExpect(jsonPath("$.errors.restSeconds").value("Rest seconds must be 0 or greater"));
    }

    @Test
    void addExerciseToWorkoutDay_returns409_whenPositionConflict() throws Exception {
        when(workoutExerciseService.addExerciseToWorkoutDay(eq(1L), eq(10L), any()))
                .thenThrow(new ResourceConflictException("Position '1' is already taken in workout day 10"));

        mockMvc.perform(post("/api/workout-days/10/exercises")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "exerciseId": 5,
                          "position": "1",
                          "targetSets": 3,
                          "targetReps": 10
                        }
                        """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void getExercisesForWorkoutDay_returns200() throws Exception {
        when(workoutExerciseService.getExercisesForWorkoutDay(1L, 10L))
                .thenReturn(List.of(new WorkoutExerciseResponse(
                        20L, 10L, 5L, "Squat", List.of("Legs"), "Barbell", "Keep back straight", "1", 4, 8, 90)));

        mockMvc.perform(get("/api/workout-days/10/exercises").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].exerciseName").value("Squat"))
                .andExpect(jsonPath("$.data[0].instructions").value("Keep back straight"));
    }

    @Test
    void updateAndDeleteWorkoutExercise_return200() throws Exception {
        when(workoutExerciseService.updateWorkoutExercise(eq(1L), eq(10L), eq(20L), any()))
                .thenReturn(new WorkoutExerciseResponse(
                        20L, 10L, 6L, "Front Squat", List.of("Legs"), "Barbell", "Elbows high", "2", 5, 5, 120));

        mockMvc.perform(put("/api/workout-days/10/exercises/20")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "exerciseId": 6,
                          "position": "2",
                          "targetSets": 5,
                          "targetReps": 5,
                          "restSeconds": 120
                        }
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.exerciseName").value("Front Squat"));

        doNothing().when(workoutExerciseService).deleteWorkoutExercise(1L, 10L, 20L);
        mockMvc.perform(delete("/api/workout-days/10/exercises/20").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }
}
