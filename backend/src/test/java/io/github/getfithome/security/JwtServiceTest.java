package io.github.getfithome.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import org.junit.jupiter.api.Test;

import io.jsonwebtoken.ExpiredJwtException;

class JwtServiceTest {

    private static final String TEST_SECRET = Base64.getEncoder()
            .encodeToString("getfithome-test-secret-key-at-least-32-bytes!".getBytes(StandardCharsets.UTF_8));

    @Test
    void generateAndExtractUserId_returnsExpectedUserId() {
        JwtService jwtService = new JwtService(TEST_SECRET, 900_000L);

        String token = jwtService.generateToken(42L);

        assertThat(jwtService.extractUserId(token)).isEqualTo(42L);
    }

    @Test
    void extractUserId_throwsExpiredJwtException_whenTokenIsExpired() {
        JwtService jwtService = new JwtService(TEST_SECRET, -1_000L);

        String expiredToken = jwtService.generateToken(42L);

        assertThatThrownBy(() -> jwtService.extractUserId(expiredToken))
                .isInstanceOf(ExpiredJwtException.class);
    }
}
