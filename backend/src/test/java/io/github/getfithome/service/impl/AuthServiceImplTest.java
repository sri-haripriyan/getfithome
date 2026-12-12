package io.github.getfithome.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;

import io.github.getfithome.entity.User;
import io.github.getfithome.entity.UserAuthProvider;
import io.github.getfithome.enums.AuthProvider;
import io.github.getfithome.repository.UserAuthProviderRepository;
import io.github.getfithome.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserAuthProviderRepository providerRepository;

    @InjectMocks
    private AuthServiceImpl authService;

    @Test
    void processOAuthLogin_returnsExistingUserAndUpdatesPicture_whenProviderIdentityExists() {
        User existingUser = new User();
        existingUser.setId(7L);
        existingUser.setEmail("alice@example.com");
        existingUser.setUsername("Alice");

        UserAuthProvider link = new UserAuthProvider();
        link.setUser(existingUser);
        link.setProvider(AuthProvider.GOOGLE);
        link.setProviderUserId("google-sub-123");

        when(providerRepository.findByProviderAndProviderUserId(AuthProvider.GOOGLE, "google-sub-123"))
                .thenReturn(Optional.of(link));
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));

        User result = authService.processOAuthLogin(
                "GOOGLE",
                "google-sub-123",
                "alice@example.com",
                "Alice",
                "https://lh3.googleusercontent.com/alice.jpg");

        assertThat(result).isSameAs(existingUser);
        assertThat(result.getProfileImageUrl()).isEqualTo("https://lh3.googleusercontent.com/alice.jpg");
    }

    @Test
    void processOAuthLogin_registersNewUserAndProviderLink_whenNewIdentity() {
        when(providerRepository.findByProviderAndProviderUserId(AuthProvider.GOOGLE, "google-sub-999"))
                .thenReturn(Optional.empty());
        when(userRepository.findByEmail("bob@example.com"))
                .thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(15L);
            return saved;
        });

        User result = authService.processOAuthLogin(
                "GOOGLE",
                "google-sub-999",
                "bob@example.com",
                "Bob",
                "https://lh3.googleusercontent.com/bob.jpg");

        assertThat(result.getId()).isEqualTo(15L);
        assertThat(result.getEmail()).isEqualTo("bob@example.com");
        assertThat(result.getUsername()).isEqualTo("Bob");
        assertThat(result.getProfileImageUrl()).isEqualTo("https://lh3.googleusercontent.com/bob.jpg");
        verify(providerRepository).save(any(UserAuthProvider.class));
    }

    @Test
    void processOAuthLogin_throwsAccountLinkingRequired_whenEmailExistsWithoutProviderLink() {
        User existing = new User();
        existing.setId(9L);
        existing.setEmail("carol@example.com");

        when(providerRepository.findByProviderAndProviderUserId(AuthProvider.GOOGLE, "google-sub-456"))
                .thenReturn(Optional.empty());
        when(userRepository.findByEmail("carol@example.com"))
                .thenReturn(Optional.of(existing));

        assertThatThrownBy(() -> authService.processOAuthLogin(
                "GOOGLE", "google-sub-456", "carol@example.com", "Carol", null))
                .isInstanceOf(OAuth2AuthenticationException.class)
                .satisfies(ex -> assertThat(((OAuth2AuthenticationException) ex).getError().getErrorCode())
                        .isEqualTo("account_linking_required"));
        verify(userRepository, never()).save(any());
    }
}
