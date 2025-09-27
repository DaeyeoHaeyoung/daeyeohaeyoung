/**
 * api/rental.ts
 * QR 및 계약 관련 API 함수들
 */

import { getRequest, postRequest } from './requests';

// 파일 업로드 관련 API
export const getUploadPresignedUrl = async (data: {
  userId: number;
  filename: string;
}) => {
  return postRequest('/files/presign-upload', data);
};

export const getPhotoUrl = async (key: string) => {
  return getRequest(`/files/photo-url?key=${encodeURIComponent(key)}`);
};

// QR 관련 API
export const issuePickupQR = async (data: {
  itemId: number;
  proposedDueAt: string;
  ttlSeconds: number;
}) => {
  return postRequest('/qr/pickup', data);
};

export const scanPickupQR = async (data: {
  token: string;
  filename: string;
}) => {
  return postRequest('/rentals/pickup/scan', data);
};

// 반납 관련 API
export const issueReturnQR = async (data: { itemId: number }) => {
  return postRequest('/api/qr/return', data);
};

export const scanReturnQR = async (data: { token: string }) => {
  return postRequest('/api/return/return/scan', data);
};

// 렌탈 상태 조회 API들
export const getRenterRentals = async () => {
  return getRequest('/rentals/renter/rentals');
};

export const getSellerInventory = async () => {
  return getRequest('/rentals/seller/inventory');
};

// 계약 관련 API - 전자서명 포함
export const draftContract = async (data: {
  itemId: number;
  dueAt: string;
  dailyRentAmount: number;
  lateFeeAmt: number;
  damageCompAmount: number;
  kid: string;
  payloadHash: string;
  userSigB64u: string;
  imageKey?: string;
}) => {
  console.log('🚀 [API] draftContract 요청 전 최종 데이터 확인:');
  console.log('📋 전체 데이터:', JSON.stringify(data, null, 2));
  console.log('🔍 각 필드 검증:');
  console.log('  - itemId:', data.itemId, '(타입:', typeof data.itemId, ')');
  console.log(
    '  - dueAt:',
    data.dueAt,
    '(유효한 날짜:',
    !isNaN(Date.parse(data.dueAt)),
    ')'
  );
  console.log(
    '  - dailyRentAmount:',
    data.dailyRentAmount,
    '(타입:',
    typeof data.dailyRentAmount,
    ')'
  );
  console.log(
    '  - lateFeeAmt:',
    data.lateFeeAmt,
    '(타입:',
    typeof data.lateFeeAmt,
    ')'
  );
  console.log(
    '  - damageCompAmount:',
    data.damageCompAmount,
    '(타입:',
    typeof data.damageCompAmount,
    ')'
  );
  console.log(
    '  - kid:',
    data.kid ? `${data.kid.slice(0, 10)}...` : 'empty',
    '(길이:',
    data.kid?.length,
    ')'
  );
  console.log(
    '  - payloadHash:',
    data.payloadHash ? `${data.payloadHash.slice(0, 10)}...` : 'empty',
    '(길이:',
    data.payloadHash?.length,
    ')'
  );
  console.log(
    '  - userSigB64u:',
    data.userSigB64u ? `${data.userSigB64u.slice(0, 10)}...` : 'empty',
    '(길이:',
    data.userSigB64u?.length,
    ')'
  );
  console.log('  - imageKey:', data.imageKey || 'empty');

  return postRequest('/rentals/draft', data);
};

export const getContractJSON = async (rentalId: string) => {
  return getRequest(`/rentals/${rentalId}/contract/payload`);
};

export const submitSignature = async (
  rentalId: string,
  data: {
    kid: string;
    payloadHash: string;
    userSigB64u: string;
    imageKey?: string;
  }
) => {
  return postRequest(`/rentals/${rentalId}/sign`, data);
};
