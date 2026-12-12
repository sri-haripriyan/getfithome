package io.github.getfithome.service;

import io.github.getfithome.entity.User;

public interface AuthService {

    User processOAuthLogin(
            String provider,
            String providerUserId,
            String email,
            String name,
            String profileImageUrl);
}
