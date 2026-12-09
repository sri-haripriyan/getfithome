package io.github.getfithome.security;

import io.github.getfithome.repository.UserRepository;
import io.jsonwebtoken.JwtException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import lombok.RequiredArgsConstructor;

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

                    userRepository.findById(userId).ifPresent(user -> {
                        AuthenticatedUser principal = new AuthenticatedUser(
                                user.getId(),
                                user.getEmail());

                        var authentication = new UsernamePasswordAuthenticationToken(
                                principal,
                                null,
                                List.of());

                        SecurityContext context = SecurityContextHolder.createEmptyContext();

                        context.setAuthentication(authentication);

                        SecurityContextHolder.setContext(context);
                    });

                } catch (JwtException | IllegalArgumentException ex) {
                    // Invalid or expired JWT: continue as unauthenticated.
                    SecurityContextHolder.clearContext();
                }
            }
        }

        filterChain.doFilter(request, response);
    }

    private Optional<String> extractToken(
            HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();

        if (cookies == null) {
            return Optional.empty();
        }

        for (Cookie cookie : cookies) {
            if ("ACCESS_TOKEN".equals(cookie.getName())) {
                return Optional.of(cookie.getValue());
            }
        }

        return Optional.empty();
    }
}
