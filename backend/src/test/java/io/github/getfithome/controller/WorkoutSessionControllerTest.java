package io.github.getfithome.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.LocalDateTime;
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
import io.github.getfithome.dto.workout.WorkoutSessionResponse;
import io.github.getfithome.entity.User;
import io.github.getfithome.enums.SessionStatus;
import io.github.getfithome.exception.GlobalExceptionHandler;
import io.github.getfithome.repository.UserAuthProviderRepository;
import io.github.getfithome.repository.UserRepository;
import io.github.getfithome.security.AuthCookieService;
import io.github.getfithome.security.CustomOAuthUserService;
import io.github.getfithome.security.JwtAuthenticationFilter;
import io.github.getfithome.security.JwtService;
import io.github.getfithome.security.OAuthFailureHandler;
import io.github.getfithome.security.OAuthSuccessHandler;
import io.github.getfithome.service.WorkoutSessionService;
import jakarta.servlet.http.Cookie;

@WebMvcTest(WorkoutSessionController.class)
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
        "app.jwt.secret=Z2V0Zml0aG9tZS10ZXN0LXNlY3JldC1rZXktYXQtbGVhc3QtMzItYnl0ZXMh",
        "app.jwt.expiration-ms=900000",
        "app.cookie.secure=false",
        "app.frontend-url=http://localhost:5173"
})
class WorkoutSessionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private WorkoutSessionService workoutSessionService;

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
    void syncSessions_requiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/workout-sessions"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void syncSessions_andGetSessions_return200() throws Exception {
        WorkoutSessionResponse response = new WorkoutSessionResponse(
                10L,
                "offline-1",
                5L,
                "Home Split",
                20L,
                "Tuesday",
                LocalDate.of(2026, 12, 15),
                LocalDateTime.of(2026, 12, 15, 9, 0),
                LocalDateTime.of(2026, 12, 15, 9, 20),
                1200,
                SessionStatus.COMPLETED,
                List.of());

        when(workoutSessionService.syncSessions(eq(1L), any())).thenReturn(List.of(response));
        when(workoutSessionService.getSessions(1L, null)).thenReturn(List.of(response));

        mockMvc.perform(post("/api/workout-sessions/sync")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "sessions": [
                            {
                              "clientSessionId": "offline-1",
                              "workoutDayId": 20,
                              "scheduledDate": "2026-12-15",
                              "durationSeconds": 1200,
                              "exercises": []
                            }
                          ]
                        }
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data[0].clientSessionId").value("offline-1"));

        mockMvc.perform(get("/api/workout-sessions").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].id").value(10))
                .andExpect(jsonPath("$.data[0].dayName").value("Tuesday"));
    }
}
