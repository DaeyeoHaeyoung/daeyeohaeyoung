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
  return postRequest('/rentals/draft', data);
};

export const getContractJSON = async (rentalId: string) => {
  return getRequest(`/rentals/${rentalId}/contract`);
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
