package io.github.getfithome.security;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

@Component
public class AuthCookieService {

    public static final String ACCESS_TOKEN_COOKIE_NAME = "ACCESS_TOKEN";
    public static final String SESSION_COOKIE_NAME = "JSESSIONID";

    private final long expirationMs;
    private final boolean secureCookie;
    private final String sameSite;

    public AuthCookieService(long expirationMs, boolean secureCookie) {
        this(expirationMs, secureCookie, "Lax");
    }

    @Autowired
    public AuthCookieService(
            @Value("${app.jwt.expiration-ms}") long expirationMs,
            @Value("${app.cookie.secure:false}") boolean secureCookie,
            @Value("${app.cookie.same-site:Lax}") String sameSite) {
        this.expirationMs = expirationMs;
        this.secureCookie = secureCookie;
        this.sameSite = sameSite;
    }

    public ResponseCookie createAccessTokenCookie(String token) {
        return ResponseCookie.from(ACCESS_TOKEN_COOKIE_NAME, token)
                .httpOnly(true)
                .secure(secureCookie)
                .path("/")
                .sameSite(sameSite)
                .maxAge(Duration.ofMillis(expirationMs))
                .build();
    }

    public ResponseCookie clearAccessTokenCookie() {
        return ResponseCookie.from(ACCESS_TOKEN_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(secureCookie)
                .path("/")
                .sameSite(sameSite)
                .maxAge(0)
                .build();
    }

    public ResponseCookie clearSessionCookie() {
        return ResponseCookie.from(SESSION_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(secureCookie)
                .path("/")
                .sameSite(sameSite)
                .maxAge(0)
                .build();
    }
}
