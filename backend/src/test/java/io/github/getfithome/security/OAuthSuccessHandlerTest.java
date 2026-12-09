package io.github.getfithome.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.test.util.ReflectionTestUtils;

import io.github.getfithome.entity.User;
import io.github.getfithome.entity.UserAuthProvider;
import io.github.getfithome.enums.AuthProvider;
import io.github.getfithome.repository.UserAuthProviderRepository;

class OAuthSuccessHandlerTest {

    private static final String TEST_SECRET = Base64.getEncoder()
            .encodeToString("getfithome-test-secret-key-at-least-32-bytes!".getBytes(StandardCharsets.UTF_8));

    @Test
    void onAuthenticationSuccess_setsHttpOnlyCookie_invalidatesSession_andRedirectsToFrontend() throws Exception {
        JwtService jwtService = new JwtService(TEST_SECRET, 900_000L);
        AuthCookieService cookieService = new AuthCookieService(900_000L, false);
        UserAuthProviderRepository providerRepository = mock(UserAuthProviderRepository.class);

        OAuthSuccessHandler handler = new OAuthSuccessHandler(jwtService, cookieService, providerRepository);
        ReflectionTestUtils.setField(handler, "frontendUrl", "http://localhost:5173");

        User user = new User();
        user.setId(21L);
        user.setEmail("alice@example.com");
        user.setUsername("Alice");

        UserAuthProvider link = new UserAuthProvider();
        link.setUser(user);
        link.setProvider(AuthProvider.GOOGLE);
        link.setProviderUserId("sub-21");

        when(providerRepository.findByProviderAndProviderUserId(AuthProvider.GOOGLE, "sub-21"))
                .thenReturn(Optional.of(link));

        OidcUser oidcUser = mock(OidcUser.class);
        when(oidcUser.getSubject()).thenReturn("sub-21");
        OAuth2AuthenticationToken auth = new OAuth2AuthenticationToken(oidcUser, List.of(), "google");

        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpSession session = new MockHttpSession();
        request.setSession(session);
        MockHttpServletResponse response = new MockHttpServletResponse();

        handler.onAuthenticationSuccess(request, response, auth);

        assertThat(response.getRedirectedUrl()).isEqualTo("http://localhost:5173");
        assertThat(session.isInvalid()).isTrue();
        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();

        List<String> setCookies = response.getHeaders(HttpHeaders.SET_COOKIE);
        assertThat(setCookies).anySatisfy(cookie -> {
            assertThat(cookie).startsWith("ACCESS_TOKEN=");
            assertThat(cookie).contains("HttpOnly");
            assertThat(cookie).contains("SameSite=Lax");
            assertThat(cookie).contains("Path=/");
        });
        assertThat(setCookies).anySatisfy(cookie -> {
            assertThat(cookie).startsWith("JSESSIONID=");
            assertThat(cookie).contains("Max-Age=0");
        });
    }
}
