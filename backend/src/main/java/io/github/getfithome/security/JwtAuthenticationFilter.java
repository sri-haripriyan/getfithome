package io.github.getfithome.security;

import io.github.getfithome.repository.UserRepository;
import io.jsonwebtoken.JwtException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final AuthCookieService authCookieService;
    private final UserRepository userRepository;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        if (SecurityContextHolder.getContext().getAuthentication() == null) {

            Optional<String> token = extractToken(request);

            if (token.isPresent()) {
                try {
                    Long userId = jwtService.extractUserId(token.get());

                    var userOpt = userRepository.findById(userId);
                    if (userOpt.isPresent()) {
                        var user = userOpt.get();
                        AuthenticatedUser principal = new AuthenticatedUser(
                                user.getId(),
                                user.getEmail(),
                                user.getUsername(),
                                user.getProfileImageUrl());

                        var authentication = new UsernamePasswordAuthenticationToken(
                                principal,
                                null,
                                List.of());

                        SecurityContext context = SecurityContextHolder.createEmptyContext();
                        context.setAuthentication(authentication);
                        SecurityContextHolder.setContext(context);
                    } else {
                        clearInvalidAuth(response);
                    }

                } catch (JwtException | IllegalArgumentException ex) {
                    // Invalid or expired JWT: clear stale cookie and continue as unauthenticated.
                    clearInvalidAuth(response);
                }
            }
        }

        filterChain.doFilter(request, response);
    }

    private void clearInvalidAuth(HttpServletResponse response) {
        SecurityContextHolder.clearContext();
        response.addHeader(
                HttpHeaders.SET_COOKIE,
                authCookieService.clearAccessTokenCookie().toString());
    }

    private Optional<String> extractToken(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();

        if (cookies == null) {
            return Optional.empty();
        }

        for (Cookie cookie : cookies) {
            if (AuthCookieService.ACCESS_TOKEN_COOKIE_NAME.equals(cookie.getName())
                    && cookie.getValue() != null
                    && !cookie.getValue().isBlank()) {
                return Optional.of(cookie.getValue());
            }
        }

        return Optional.empty();
    }
}
