package com.joeun.daeyeohaeyoung.global.security;

import com.joeun.daeyeohaeyoung.domain.auth.entity.OAuthProvider;
import com.joeun.daeyeohaeyoung.domain.auth.entity.UserOAuth;
import com.joeun.daeyeohaeyoung.domain.auth.service.UserOAuthService;
import com.joeun.daeyeohaeyoung.domain.user.entity.User;
import com.joeun.daeyeohaeyoung.domain.user.entity.UserRole;
import com.joeun.daeyeohaeyoung.infra.jwt.JwtProvider;
import com.joeun.daeyeohaeyoung.infra.jwt.JwtToken;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.NoSuchElementException;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class Oauth2AuthenticationSuccessHandler implements AuthenticationSuccessHandler {

    private final JwtProvider jwtProvider;
    private final UserOAuthService oAuthDomainService;

    @Value("${url.redirect.base}")
    private String REDIRECT_URL;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException, ServletException {
        OidcUser oidcUser = (OidcUser) authentication.getPrincipal();
        String sub = oidcUser.getSubject();
        OAuthProvider provider = ((CustomOidcUser) oidcUser).getProvider();

        Optional<UserOAuth> oAuthIdentity = oAuthDomainService.findWithUserBySubAndProvider(sub, provider);

        if (oAuthIdentity.isEmpty()) {
            String tempToken = jwtProvider.provideTokens(sub, UserRole.GUEST).accessToken();
            response.addCookie(createTempTokenCookie(tempToken));
            response.sendRedirect(REDIRECT_URL + "/signup");
            return;
        }

        User user = Optional.ofNullable(oAuthIdentity.get().getUser())
                .orElseThrow(() -> new NoSuchElementException("사용자를 찾을 수 없음"));

        JwtToken token = jwtProvider.provideTokens(
                user.getId().toString(),
                user.getRole()
        );

        response.addCookie(createAccessTokenCookie(token.accessToken()));
        response.addCookie(createRefreshTokenCookie(token.refreshToken()));

        response.sendRedirect(REDIRECT_URL);
    }

    private Cookie createAccessTokenCookie(String accessToken) {
        Cookie cookie = new Cookie("access_token", accessToken);
        cookie.setHttpOnly(false);
        cookie.setPath("/");
        // cookie.setSecure(true);
        cookie.setMaxAge(60 * 15); // 15분
        return cookie;
    }

    private Cookie createRefreshTokenCookie(String refreshToken) {
        Cookie cookie = new Cookie("refresh_token", refreshToken);
        cookie.setHttpOnly(true);
        cookie.setPath("/");
        cookie.setMaxAge(60 * 60 * 24); // 24시간
        return cookie;
    }

    private Cookie createTempTokenCookie(String tempToken) {
        Cookie cookie = new Cookie("temp_token", tempToken);
        cookie.setHttpOnly(true);
        cookie.setPath("/");
        cookie.setMaxAge(60 * 5); // 5분
        return cookie;
    }
}