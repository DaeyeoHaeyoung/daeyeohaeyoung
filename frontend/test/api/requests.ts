/**
 * api/requests.ts
 * 기본 HTTP 요청 함수들 (토큰 리프레시 자동 처리)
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
