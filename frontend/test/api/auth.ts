/**
 * api/auth.ts
 * 인증 관련 API 함수들
 */

import { postRequest, deleteRequest } from './requests';

// 로그인 API
export const login = async (data: { email: string; password: string }) => {
  return postRequest('/v1/auth/login', data);
};

// 카카오 로그인 - 개발자 로그인으로 변경
export const kakaoLogin = async (data: { email: string; name: string }) => {
  return postRequest('/v1/auth/developer-login', data);
};

// 회원가입 API
export const signup = async (data: {
  email: string;
  password: string;
  name: string;
  location: string;
}) => {
  return postRequest('/v1/auth/signup', data);
};

// 토큰 리프레시 API (직접 fetch 사용, 순환 참조 방지)
export const refreshToken = async (refreshToken: string) => {
  // axios 인터셉터를 거치지 않고 직접 fetch 사용
  const { default: config } = await import('@/config/environment');

  const response = await fetch(`${config.apiUrl}/v1/auth/refresh`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      refresh_token: refreshToken,
    },
  });

  if (!response.ok) {
    throw new Error(`토큰 리프레시 실패: ${response.status}`);
  }

  return response.json();
};

// 로그아웃 API (토큰 수동 전달)
export const logout = async (accessToken: string, refreshToken: string) => {
  return deleteRequest('/v1/auth/logout', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      refresh_token: refreshToken,
    },
  });
};
