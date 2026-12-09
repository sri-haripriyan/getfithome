package io.github.getfithome.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import io.github.getfithome.security.AuthenticatedUser;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

        @GetMapping("/google-user")
        public GoogleUserInfo getGoogleUser(
                        @AuthenticationPrincipal OidcUser oidcUser) {

                return new GoogleUserInfo(
                                oidcUser.getSubject(),
                                oidcUser.getFullName(),
                                oidcUser.getEmail(),
                                oidcUser.getEmailVerified(),
                                oidcUser.getPicture());
        }

        public record GoogleUserInfo(
                        String providerUserId,
                        String name,
                        String email,
                        Boolean emailVerified,
                        String picture) {
        }

        @GetMapping("/me")
        public AuthenticatedUser getCurrentUser(
                        @AuthenticationPrincipal AuthenticatedUser principal) {
                return principal;
        }
}
