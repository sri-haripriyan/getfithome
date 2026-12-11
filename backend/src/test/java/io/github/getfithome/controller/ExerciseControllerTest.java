package io.github.getfithome.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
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
import io.github.getfithome.dto.exercise.CreateExerciseResponse;
import io.github.getfithome.dto.exercise.ExerciseResponse;
import io.github.getfithome.entity.User;
import io.github.getfithome.exception.GlobalExceptionHandler;
import io.github.getfithome.exception.ResourceConflictException;
import io.github.getfithome.exception.ResourceNotFoundException;
import io.github.getfithome.repository.UserAuthProviderRepository;
import io.github.getfithome.repository.UserRepository;
import io.github.getfithome.security.AuthCookieService;
import io.github.getfithome.security.CustomOAuthUserService;
import io.github.getfithome.security.JwtAuthenticationFilter;
import io.github.getfithome.security.JwtService;
import io.github.getfithome.security.OAuthFailureHandler;
import io.github.getfithome.security.OAuthSuccessHandler;
import io.github.getfithome.service.ExerciseService;
import jakarta.servlet.http.Cookie;

@WebMvcTest(ExerciseController.class)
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
class ExerciseControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private ExerciseService exerciseService;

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
    void endpoints_requireAuthentication() throws Exception {
        mockMvc.perform(get("/api/exercises"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Unauthorized"));
    }

    @Test
    void createExercise_returns201_whenValidWithMultipleMuscleGroups() throws Exception {
        when(exerciseService.createExercise(any()))
                .thenReturn(new CreateExerciseResponse(
                        10L,
                        "Squat",
                        List.of("Glutes", "Legs"),
                        "Barbell",
                        "Keep back straight"));

        mockMvc.perform(post("/api/exercises")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name": "Squat",
                          "muscleGroups": ["Legs", "Glutes"],
                          "equipment": "Barbell",
                          "instructions": "Keep back straight"
                        }
                        """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "http://localhost/api/exercises/10"))
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.status").value(201))
                .andExpect(jsonPath("$.message").value("Exercise created successfully"))
                .andExpect(jsonPath("$.data.id").value(10))
                .andExpect(jsonPath("$.data.name").value("Squat"))
                .andExpect(jsonPath("$.data.muscleGroups[0]").value("Glutes"))
                .andExpect(jsonPath("$.data.muscleGroups[1]").value("Legs"));
    }

    @Test
    void createExercise_returns400WithFieldErrors_whenValidationFails() throws Exception {
        String longMuscleGroup = "a".repeat(101);

        mockMvc.perform(post("/api/exercises")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name": "   ",
                          "muscleGroups": ["%s"]
                        }
                        """.formatted(longMuscleGroup)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.errors.name").value("Exercise name is required"))
                .andExpect(jsonPath("$.errors['muscleGroups[0]']")
                        .value("Muscle group must not exceed 100 characters"));
    }

    @Test
    void createExercise_returns400_whenJsonMalformed() throws Exception {
        mockMvc.perform(post("/api/exercises")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{ invalid json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Malformed or missing JSON request body"));
    }

    @Test
    void createExercise_returns409_whenDuplicateName() throws Exception {
        when(exerciseService.createExercise(any()))
                .thenThrow(new ResourceConflictException("An exercise with name 'Squat' already exists"));

        mockMvc.perform(post("/api/exercises")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name": "Squat"
                        }
                        """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("An exercise with name 'Squat' already exists"));
    }

    @Test
    void getAllExercises_returns200() throws Exception {
        when(exerciseService.getAllExercises("push", null, null))
                .thenReturn(List.of(new ExerciseResponse(
                        1L,
                        "Push Up",
                        List.of("Arms", "Chest"),
                        "Bodyweight",
                        null)));

        mockMvc.perform(get("/api/exercises").param("search", "push").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].id").value(1))
                .andExpect(jsonPath("$.data[0].name").value("Push Up"))
                .andExpect(jsonPath("$.data[0].muscleGroups[1]").value("Chest"));
    }

    @Test
    void getExerciseById_returns404_whenNotFound() throws Exception {
        when(exerciseService.getExerciseById(99L))
                .thenThrow(new ResourceNotFoundException("Exercise not found with id: 99"));

        mockMvc.perform(get("/api/exercises/99").cookie(authCookie))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Exercise not found with id: 99"));
    }

    @Test
    void getExerciseById_returns400_whenIdNotPositiveOrInvalidType() throws Exception {
        mockMvc.perform(get("/api/exercises/0").cookie(authCookie))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors.id").value("Exercise id must be a positive number"));

        mockMvc.perform(get("/api/exercises/abc").cookie(authCookie))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Invalid value 'abc' for parameter 'id'"));
    }

    @Test
    void updateExercise_returns200_whenValid() throws Exception {
        when(exerciseService.updateExercise(eq(1L), any()))
                .thenReturn(new ExerciseResponse(
                        1L,
                        "Diamond Push Up",
                        List.of("Arms", "Chest"),
                        "Bodyweight",
                        "Hands close"));

        mockMvc.perform(put("/api/exercises/1")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name": "Diamond Push Up",
                          "muscleGroups": ["Arms", "Chest"],
                          "equipment": "Bodyweight",
                          "instructions": "Hands close"
                        }
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.name").value("Diamond Push Up"))
                .andExpect(jsonPath("$.data.muscleGroups[0]").value("Arms"));
    }

    @Test
    void deleteExercise_returns200_whenDeleted_and409_whenInUse() throws Exception {
        doNothing().when(exerciseService).deleteExercise(1L);
        mockMvc.perform(delete("/api/exercises/1").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Exercise deleted successfully"));

        doThrow(new ResourceConflictException(
                "Cannot delete exercise \"Squat\" because it is used in workouts or sessions"))
                .when(exerciseService).deleteExercise(2L);
        mockMvc.perform(delete("/api/exercises/2").cookie(authCookie))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message")
                        .value("Cannot delete exercise \"Squat\" because it is used in workouts or sessions"));
    }
}
