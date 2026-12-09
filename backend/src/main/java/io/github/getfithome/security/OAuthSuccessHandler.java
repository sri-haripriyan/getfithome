package io.github.getfithome.security;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import io.github.getfithome.entity.UserAuthProvider;
import io.github.getfithome.enums.AuthProvider;
import io.github.getfithome.repository.UserAuthProviderRepository;

import java.io.IOException;
import java.time.Duration;

@Component
@RequiredArgsConstructor
public class OAuthSuccessHandler
                implements AuthenticationSuccessHandler {

        private final JwtService jwtService;
        private final UserAuthProviderRepository providerRepository;

        @Value("${app.frontend-url}")
        private String frontendUrl;

        @Value("${app.jwt.expiration-ms}")
        private long expirationMs;

        @Value("${app.cookie.secure:false}")
        private boolean secureCookie;

        @Override
        public void onAuthenticationSuccess(
                        HttpServletRequest request,
                        HttpServletResponse response,
                        Authentication authentication) throws IOException, ServletException {

                OidcUser oidcUser = (OidcUser) authentication.getPrincipal();

                OAuth2AuthenticationToken oauthToken = (OAuth2AuthenticationToken) authentication;

                AuthProvider provider = AuthProvider.valueOf(
                                oauthToken.getAuthorizedClientRegistrationId()
                                                .toUpperCase());

                String providerUserId = oidcUser.getSubject();

                // Retrieve the application user associated with this identity.
                UserAuthProvider userAuthProvider = providerRepository
                                .findByProviderAndProviderUserId(
                                                provider,
                                                providerUserId)
                                .orElseThrow(() -> new ServletException(
                                                "Authenticated provider identity not found"));

                Long userId = userAuthProvider.getUser().getId();

                // Generate our application's JWT.
                String jwt = jwtService.generateToken(userId);

                // Store JWT in an HttpOnly cookie.
                ResponseCookie cookie = ResponseCookie
                                .from("ACCESS_TOKEN", jwt)
                                .httpOnly(true)
                                .secure(secureCookie)
                                .path("/")
                                .sameSite("Lax")
                                .maxAge(Duration.ofMillis(expirationMs))
                                .build();

                response.addHeader(
                                HttpHeaders.SET_COOKIE,
                                cookie.toString());
                HttpSession session = request.getSession(false);

                if (session != null) {
                        session.invalidate();
                }

                // The next request will be authenticated by the JWT filter.
                SecurityContextHolder.clearContext();
                // Redirect to the frontend.
                response.sendRedirect(frontendUrl);
        }
}
