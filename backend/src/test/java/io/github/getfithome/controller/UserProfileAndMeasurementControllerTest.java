package io.github.getfithome.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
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
import io.github.getfithome.dto.profile.UserMeasurementResponse;
import io.github.getfithome.dto.profile.UserProfileResponse;
import io.github.getfithome.entity.User;
import io.github.getfithome.enums.ExperienceLevel;
import io.github.getfithome.enums.Gender;
import io.github.getfithome.exception.GlobalExceptionHandler;
import io.github.getfithome.repository.UserAuthProviderRepository;
import io.github.getfithome.repository.UserRepository;
import io.github.getfithome.security.AuthCookieService;
import io.github.getfithome.security.CustomOAuthUserService;
import io.github.getfithome.security.JwtAuthenticationFilter;
import io.github.getfithome.security.JwtService;
import io.github.getfithome.security.OAuthFailureHandler;
import io.github.getfithome.security.OAuthSuccessHandler;
import io.github.getfithome.service.UserMeasurementService;
import io.github.getfithome.service.UserProfileService;
import jakarta.servlet.http.Cookie;

@WebMvcTest({ UserProfileController.class, UserMeasurementController.class })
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
class UserProfileAndMeasurementControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private UserProfileService userProfileService;

    @MockitoBean
    private UserMeasurementService measurementService;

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
        user.setProfileImageUrl("https://example.com/avatar.jpg");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        authCookie = new Cookie("ACCESS_TOKEN", jwtService.generateToken(1L));
    }

    @Test
    void getProfile_returns200() throws Exception {
        when(userProfileService.getProfile(1L)).thenReturn(new UserProfileResponse(
                1L,
                "Fit User",
                "fit@example.com",
                "https://example.com/avatar.jpg",
                LocalDate.of(1998, 5, 10),
                Gender.MALE,
                ExperienceLevel.INTERMEDIATE,
                "Build Muscle"));

        mockMvc.perform(get("/api/profile").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.username").value("Fit User"))
                .andExpect(jsonPath("$.data.profileImageUrl").value("https://example.com/avatar.jpg"))
                .andExpect(jsonPath("$.data.experienceLevel").value("INTERMEDIATE"));
    }

    @Test
    void updateProfile_returns200_andValidatesInput() throws Exception {
        when(userProfileService.updateProfile(eq(1L), any())).thenReturn(new UserProfileResponse(
                1L,
                "Updated User",
                "fit@example.com",
                "https://example.com/avatar.jpg",
                LocalDate.of(1998, 5, 10),
                Gender.FEMALE,
                ExperienceLevel.ADVANCED,
                "Strength"));

        mockMvc.perform(put("/api/profile")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "username": "Updated User",
                          "dateOfBirth": "1998-05-10",
                          "gender": "FEMALE",
                          "experienceLevel": "ADVANCED",
                          "fitnessGoal": "Strength"
                        }
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username").value("Updated User"))
                .andExpect(jsonPath("$.data.gender").value("FEMALE"));

        mockMvc.perform(put("/api/profile")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "username": "   "
                        }
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.username").value("Name is required"));
    }

    @Test
    void measurements_getLatestAndLogMeasurement() throws Exception {
        when(measurementService.getLatestMeasurement(1L)).thenReturn(new UserMeasurementResponse(
                10L,
                new BigDecimal("175.50"),
                new BigDecimal("72.30"),
                LocalDateTime.of(2026, 12, 11, 13, 0)));

        mockMvc.perform(get("/api/measurements/latest").cookie(authCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.height").value(175.5))
                .andExpect(jsonPath("$.data.weight").value(72.3));

        when(measurementService.logMeasurement(eq(1L), any())).thenReturn(new UserMeasurementResponse(
                11L,
                new BigDecimal("175.50"),
                new BigDecimal("71.80"),
                LocalDateTime.of(2026, 12, 11, 13, 20)));

        mockMvc.perform(post("/api/measurements")
                .cookie(authCookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "height": 175.50,
                          "weight": 71.80
                        }
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.weight").value(71.8));
    }
}
