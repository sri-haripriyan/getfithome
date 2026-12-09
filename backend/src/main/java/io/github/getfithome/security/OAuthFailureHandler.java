package io.github.getfithome.security;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.stereotype.Component;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class OAuthFailureHandler implements AuthenticationFailureHandler {

    private final AuthCookieService authCookieService;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Override
    public void onAuthenticationFailure(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException exception) throws IOException, ServletException {

        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();

        response.addHeader(HttpHeaders.SET_COOKIE, authCookieService.clearSessionCookie().toString());
        response.addHeader(HttpHeaders.SET_COOKIE, authCookieService.clearAccessTokenCookie().toString());

        String errorCode = "oauth_login_failed";
        if (exception instanceof OAuth2AuthenticationException oauthEx && oauthEx.getError() != null) {
            errorCode = oauthEx.getError().getErrorCode();
        }

        String separator = frontendUrl.contains("?") ? "&" : "?";
        String redirectUrl = frontendUrl + separator + "auth_error="
                + URLEncoder.encode(errorCode, StandardCharsets.UTF_8);

        response.sendRedirect(redirectUrl);
    }
}
