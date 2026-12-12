package io.github.getfithome.security;

public record AuthenticatedUser(
        Long id,
        String email,
        String username,
        String profileImageUrl) {
}
