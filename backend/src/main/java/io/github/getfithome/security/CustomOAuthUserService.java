package io.github.getfithome.security;

import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;

import io.github.getfithome.service.AuthService;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CustomOAuthUserService extends OidcUserService {

    private final AuthService authService;

    @Override
    public OidcUser loadUser(OidcUserRequest userRequest)
            throws OAuth2AuthenticationException {

        // 1. Let Spring Security retrieve and validate Google's identity.
        OidcUser oidcUser = super.loadUser(userRequest);

        // 2. Extract Google claims.
        String provider = userRequest
                .getClientRegistration()
                .getRegistrationId()
                .toUpperCase();

        String providerUserId = oidcUser.getSubject();
        String email = oidcUser.getEmail();

        // 3. Validate email.
        if (email == null || email.isBlank() ||
                !Boolean.TRUE.equals(oidcUser.getEmailVerified())) {
            throw new OAuth2AuthenticationException(
                    new OAuth2Error(
                            "unverified_email",
                            "Google account must have a verified email address",
                            null),
                    "Google account must have a verified email address");
        }

        String name = resolveDisplayName(oidcUser, email);
        String profileImageUrl = oidcUser.getPicture();

        // 4. Find existing user or register a new user.
        authService.processOAuthLogin(
                provider,
                providerUserId,
                email,
                name,
                profileImageUrl);

        // 5. Return authenticated OIDC principal to Spring Security.
        return oidcUser;
    }

    private String resolveDisplayName(OidcUser oidcUser, String email) {
        if (oidcUser.getFullName() != null && !oidcUser.getFullName().isBlank()) {
            return oidcUser.getFullName();
        }
        if (oidcUser.getGivenName() != null && !oidcUser.getGivenName().isBlank()) {
            return oidcUser.getGivenName();
        }
        return email;
    }
}
