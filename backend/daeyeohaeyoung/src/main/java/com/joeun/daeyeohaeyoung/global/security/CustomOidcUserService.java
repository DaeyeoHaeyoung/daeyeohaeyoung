package com.joeun.daeyeohaeyoung.global.security;

import com.joeun.daeyeohaeyoung.domain.auth.entity.OAuthProvider;
import com.joeun.daeyeohaeyoung.domain.auth.service.UserOAuthService;
import com.joeun.daeyeohaeyoung.domain.user.dto.RegistUserTempDto;
import com.joeun.daeyeohaeyoung.domain.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
@RequiredArgsConstructor
public class CustomOidcUserService extends OidcUserService {

    private final UserService userService;
    private final UserOAuthService userOAuthService;

    @Override
    public OidcUser loadUser(OidcUserRequest userRequest) throws OAuth2AuthenticationException {
        OidcUser oidcUser = super.loadUser(userRequest);

        OAuthProvider provider = OAuthProvider.from(userRequest.getClientRegistration().getRegistrationId());
        String sub = oidcUser.getSubject();
        String name = null;
        String profileImage = null;

        switch (provider) {
            case KAKAO -> {
                name = (String) oidcUser.getAttributes().get("nickname");
                profileImage = (String) oidcUser.getAttributes().get("picture");
            }
            case NAVER -> {

            }
            case GOOGLE -> {

            }
        }

        RegistUserTempDto registUserTempDto = RegistUserTempDto.builder()
                .sub(sub)
                .provider(provider)
                .name(name)
                .profileImage(profileImage)
                .build();

        if (userOAuthService.findWithUserBySubAndProvider(sub, provider).isEmpty()){
            userService.createTempUser(registUserTempDto);
        }

        return new CustomOidcUser(oidcUser, provider);
    }
}
