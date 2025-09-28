/**
 * api/user.ts
 * 사용자 관련 API 함수들
 */

import { getRequest, deleteRequest } from './requests';

// 신뢰도 응답 타입 정의
export interface ReliabilityResponse {
  userId: number;
  reliabilityTemp: number;
}

// 유저 정보 조회 API
export const getCurrentUser = async () => {
  return getRequest('/v1/users/me');
};

// 사용자 신뢰도 조회 API
export const getUserReliability = async (
  userId: number
): Promise<ReliabilityResponse> => {
  const response = await getRequest<ReliabilityResponse>(
    `/v1/users/${userId}/reliability`
  );
  return response.data || response;
};

// 유저 탈퇴 API
export const deleteCurrentUser = async () => {
  return deleteRequest('/v1/users');
};
