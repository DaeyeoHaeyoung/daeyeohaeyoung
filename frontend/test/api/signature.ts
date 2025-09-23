/**
 * api/signature.ts
 * 전자서명 관련 API 함수들
 */

import { postRequest } from './requests';

// 공개키 등록 API 응답 타입
interface RegisterPublicKeyResponse {
  code: string;
  data: {
    fingerprintSha256: string;
    kid: string;
    status: string;
  };
  message: string;
}

// 전자서명 관련 API
export const registerPublicKey = async (data: {
  algorithm: string;
  publicKeyPem: string;
}): Promise<RegisterPublicKeyResponse> => {
  // 회원가입 중이므로 인증 토큰 없이 호출
  return postRequest('/keys/register', data, {
    headers: {
      'Content-Type': 'application/json',
    },
    skipAuth: true, // 인증 건너뛰기
  });
};
