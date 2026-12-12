package io.github.getfithome.service.impl;

import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.stereotype.Service;

import io.github.getfithome.entity.User;
import io.github.getfithome.entity.UserAuthProvider;
import io.github.getfithome.enums.AuthProvider;
import io.github.getfithome.repository.UserAuthProviderRepository;
import io.github.getfithome.repository.UserRepository;
import io.github.getfithome.service.AuthService;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final UserAuthProviderRepository providerRepository;

    @Override
    @Transactional
    public User processOAuthLogin(
            String provider,
            String providerUserId,
            String email,
            String name,
            String profileImageUrl) {
        AuthProvider authProvider = AuthProvider.valueOf(provider);

        // 1. Check whether this provider identity already exists.
        return providerRepository
                .findByProviderAndProviderUserId(
                        authProvider,
                        providerUserId)
                .map(link -> {
                    User existing = link.getUser();
                    if (profileImageUrl != null && !profileImageUrl.isBlank()
                            && !profileImageUrl.equals(existing.getProfileImageUrl())) {
                        existing.setProfileImageUrl(profileImageUrl);
                        return userRepository.save(existing);
                    }
                    return existing;
                })
                .orElseGet(() -> registerNewUser(
                        authProvider,
                        providerUserId,
                        email,
                        name,
                        profileImageUrl));
    }

    private User registerNewUser(
            AuthProvider provider,
            String providerUserId,
            String email,
            String name,
            String profileImageUrl) {
        // 2. Prevent automatic linking using email alone.
        if (userRepository.findByEmail(email).isPresent()) {
            throw new OAuth2AuthenticationException(
                    new OAuth2Error("account_linking_required"),
                    "An account with this email already exists. "
                            + "Explicit account linking is required.");
        }

        // 3. Create application user.
        User user = new User();
        user.setEmail(email);
        user.setUsername(name);
        if (profileImageUrl != null && !profileImageUrl.isBlank()) {
            user.setProfileImageUrl(profileImageUrl);
        }

        user = userRepository.save(user);

        // 4. Associate Google identity with the user.
        UserAuthProvider userAuthProvider = new UserAuthProvider();
        userAuthProvider.setUser(user);
        userAuthProvider.setProvider(provider);
        userAuthProvider.setProviderUserId(providerUserId);
        userAuthProvider.setProviderEmail(email);

        providerRepository.save(userAuthProvider);

        return user;
    }
}
