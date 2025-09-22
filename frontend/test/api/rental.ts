/**
 * api/rental.ts
 * QR 및 계약 관련 API 함수들
 */

import { getRequest, postRequest } from './requests';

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

// 계약 관련 API
export const draftContract = async (data: {
  itemId: number;
  dueAt: string;
  dailyRentAmount: number;
  lateFeeAmt: number;
  damageCompAmount: number;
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
