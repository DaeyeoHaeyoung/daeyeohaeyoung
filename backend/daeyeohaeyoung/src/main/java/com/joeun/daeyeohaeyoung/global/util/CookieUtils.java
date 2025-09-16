package com.joeun.daeyeohaeyoung.global.util;

import jakarta.servlet.http.Cookie;

public class CookieUtils {

    private CookieUtils() {
        throw new IllegalStateException("Utility class");
    }

    public static Cookie clearAccessTokenCookie() {
        Cookie cookie = new Cookie("accessToken", null);
        cookie.setPath("/");
        cookie.setHttpOnly(true);
        cookie.setMaxAge(0); // 즉시 만료
        return cookie;
    }

    public static Cookie clearRefreshTokenCookie() {
        Cookie cookie = new Cookie("refreshToken", null);
        cookie.setPath("/");
        cookie.setHttpOnly(true);
        cookie.setMaxAge(0); // 즉시 만료
        return cookie;
    }

    public static Cookie createAccessTokenCookie(String accessToken) {
        Cookie cookie = new Cookie("access_token", accessToken);
        cookie.setHttpOnly(false);
        cookie.setPath("/");
        // cookie.setSecure(true);
        cookie.setMaxAge(60 * 15); // 15분
        return cookie;
    }

    public static Cookie createRefreshTokenCookie(String refreshToken) {
        Cookie cookie = new Cookie("refresh_token", refreshToken);
        cookie.setHttpOnly(true);
        cookie.setPath("/");
        cookie.setMaxAge(60 * 60 * 24); // 24시간
        return cookie;
    }

    public static Cookie createTempTokenCookie(String tempToken) {
        Cookie cookie = new Cookie("temp_token", tempToken);
        cookie.setHttpOnly(true);
        cookie.setPath("/");
        cookie.setMaxAge(60 * 5); // 5분
        return cookie;
    }
}
