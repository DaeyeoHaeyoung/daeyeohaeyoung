/**
 * api/requests.ts
 * API 요청을 보내는 함수들
 * @param url 요청할 API 경로 (예: /users/1)
 * @param config Axios 설정 객체 (선택)
 * @returns 응답 데이터
 */

import { api } from './client';
import type { AxiosRequestConfig } from 'axios';

export const getRequest = async <T = any>(
  url: string,
  config?: AxiosRequestConfig
) => {
  const response = await api.get<T>(url, config);
  return response.data;
};

export const postRequest = async <T = any, D = any>(
  url: string,
  data?: D,
  config?: AxiosRequestConfig
) => {
  // tempToken 처리 제거 - 일반 API 호출로 통일

  const response = await api.post<T>(url, data, config);
  return response.data;
};

export const patchRequest = async <T = any, D = any>(
  url: string,
  data?: D,
  config?: AxiosRequestConfig
) => {
  const response = await api.patch<T>(url, data, config);
  return response.data;
};

export const deleteRequest = async <T = any>(
  url: string,
  config?: AxiosRequestConfig
) => {
  const response = await api.delete<T>(url, config);
  return response.data;
};

// 유저 정보 조회 API
export const getCurrentUser = async () => {
  return getRequest('/v1/users/me');
};

// 유저 탈퇴 API
export const deleteCurrentUser = async () => {
  return deleteRequest('/v1/users');
};
