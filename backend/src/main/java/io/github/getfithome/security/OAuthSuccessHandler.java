package io.github.getfithome.security;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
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

@Component
@RequiredArgsConstructor
public class OAuthSuccessHandler
                implements AuthenticationSuccessHandler {

        private final JwtService jwtService;
        private final AuthCookieService authCookieService;
        private final UserAuthProviderRepository providerRepository;

        @Value("${app.frontend-url}")
        private String frontendUrl;

        @Override
        public void onAuthenticationSuccess(
                        HttpServletRequest request,
                        HttpServletResponse response,
                        Authentication authentication) throws IOException, ServletException {

                if (!(authentication instanceof OAuth2AuthenticationToken oauthToken)
                                || !(authentication.getPrincipal() instanceof OidcUser oidcUser)) {
                        throw new ServletException("Unsupported authentication principal");
                }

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
                response.addHeader(
                                HttpHeaders.SET_COOKIE,
                                authCookieService.createAccessTokenCookie(jwt).toString());

                HttpSession session = request.getSession(false);
                if (session != null) {
                        session.invalidate();
                }
                response.addHeader(
                                HttpHeaders.SET_COOKIE,
                                authCookieService.clearSessionCookie().toString());

                // The next request will be authenticated by the JWT filter.
                SecurityContextHolder.clearContext();

                // Redirect to the frontend.
                response.sendRedirect(frontendUrl);
        }
}
