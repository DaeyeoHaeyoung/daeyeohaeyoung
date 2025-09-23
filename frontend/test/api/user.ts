/**
 * api/user.ts
 * 사용자 관련 API 함수들
 */

import { getRequest, deleteRequest } from './requests';

// 유저 정보 조회 API
export const getCurrentUser = async () => {
  return getRequest('/v1/users/me');
};

// 유저 탈퇴 API
export const deleteCurrentUser = async () => {
  return deleteRequest('/v1/users');
};
