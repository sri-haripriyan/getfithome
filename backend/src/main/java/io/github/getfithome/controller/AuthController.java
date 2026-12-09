package io.github.getfithome.controller;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import io.github.getfithome.security.AuthCookieService;
import io.github.getfithome.security.AuthenticatedUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

        private final AuthCookieService authCookieService;

        @GetMapping("/me")
        public AuthenticatedUser getCurrentUser(
                        @AuthenticationPrincipal AuthenticatedUser principal) {
                if (principal == null) {
                        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unauthorized");
                }
                return principal;
        }

        @PostMapping("/logout")
        public ResponseEntity<Void> logout(HttpServletRequest request) {
                HttpSession session = request.getSession(false);
                if (session != null) {
                        session.invalidate();
                }
                SecurityContextHolder.clearContext();

                return ResponseEntity.noContent()
                                .header(HttpHeaders.SET_COOKIE,
                                                authCookieService.clearAccessTokenCookie().toString())
                                .header(HttpHeaders.SET_COOKIE,
                                                authCookieService.clearSessionCookie().toString())
                                .build();
        }
}
