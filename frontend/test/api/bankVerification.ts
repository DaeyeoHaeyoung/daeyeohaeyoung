/**
 * api/bankVerification.ts
 * 은행 계좌 인증 관련 API
 */

import { api } from './client';
import config from '@/config/environment';
import { getUserKeyByAccountNumber } from '@/utils/accountMapping';

// 1원 송금 요청 타입
export interface MicroDepositRequest {
  accountNo: string;
  email: string;
}

// 1원 송금 검증 요청 타입
export interface MicroDepositVerifyRequest {
  accountNo: string;
  email: string;
  authCode: string; // 4자리 인증코드
}

// 거래내역 조회 요청 타입
export interface TransactionRequest {
  accountNo: string;
  userKey: string;
  asDateTime?: boolean;
}

// 거래내역 응답 타입
export interface TransactionItem {
  transactionDate: string;
  transactionTime: string;
  transactionDateTime: string | null;
  transactionType: string;
  transactionTypeName: string;
  transactionBalance: string;
  transactionAfterBalance: string;
  transactionSummary: string;
}

export interface TransactionResponse {
  list: TransactionItem[];
}

// 1원 송금 응답 타입
export interface MicroDepositResponse {
  data: {
    status: string;
    accountNoMasked: string;
    companyName: string;
    externalTxId: string | null;
    errorMessage: string | null;
    // 추가 필드들 (실제 응답에 따라)
    holdLedgerId?: number;
    rentalId?: number;
    payerUserId?: number;
    purpose?: string;
    amount?: number;
    postedAt?: string;
    createdAt?: string;
  };
}

// 1원 송금 검증 응답 타입
export interface MicroDepositVerifyResponse {
  data: {
    holdLedgerId: number;
    rentalId: number;
    payerUserId: number;
    purpose: string;
    amount: number;
    status: string;
    externalTxId: string;
    postedAt: string;
    createdAt: string;
    errorMessage: string;
  };
}

/**
 * 1원 송금 요청
 * @param accountNo 계좌번호
 * @param email 이메일
 * @returns 송금 결과
 */
export const requestMicroDeposit = async (
  accountNo: string,
  email: string
): Promise<MicroDepositResponse> => {
  const requestData: MicroDepositRequest = {
    accountNo,
    email,
  };

  console.log('🏦 [API] 1원 송금 요청:', requestData);

  try {
    // 마이크로 예금 API는 /api 접두사 없이 직접 호출
    const fullUrl = `${config.apiBaseUrl}/bank-verifications/micro-deposits`;
    console.log('🏦 [API] 전체 URL:', fullUrl);

    const response = await api.post<MicroDepositResponse>(fullUrl, requestData);

    console.log('✅ [API] 1원 송금 응답:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ [API] 1원 송금 실패:', error);
    throw error;
  }
};

/**
 * 거래내역 조회
 * @param accountNo 계좌번호
 * @param userKey 사용자 키
 * @param asDateTime 날짜시간 형식 여부
 * @returns 거래내역 목록
 */
export const getTransactions = async (
  accountNo: string,
  userKey?: string, // userKey는 선택적으로, 없으면 계좌번호로 매핑
  asDateTime: boolean = false
): Promise<TransactionResponse> => {
  // userKey가 없으면 계좌번호로 매핑해서 찾기
  const resolvedUserKey = userKey || getUserKeyByAccountNumber(accountNo);
  console.log('📊 [API] 거래내역 조회 요청:', {
    accountNo,
    originalUserKey: userKey,
    resolvedUserKey,
    asDateTime,
  });

  try {
    const params = new URLSearchParams({
      userKey: resolvedUserKey,
      asDateTime: asDateTime.toString(),
    });

    const fullUrl = `${config.apiUrl}/fin/accounts/${accountNo}/transactions?${params}`;
    console.log('📊 [API] 거래내역 전체 URL:', fullUrl);

    const response = await api.get<TransactionResponse>(fullUrl);

    console.log('✅ [API] 거래내역 조회 응답:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ [API] 거래내역 조회 실패:', error);
    throw error;
  }
};

/**
 * 1원 송금 검증
 * @param accountNo 계좌번호
 * @param email 이메일
 * @param authCode 4자리 인증코드
 * @returns 검증 결과
 */
export const verifyMicroDeposit = async (
  accountNo: string,
  email: string,
  authCode: string
): Promise<MicroDepositVerifyResponse> => {
  const requestData: MicroDepositVerifyRequest = {
    accountNo,
    email,
    authCode,
  };

  console.log('🔍 [API] 1원 송금 검증 요청:', requestData);

  try {
    // 1원 송금 검증 API는 /api 접두사 없이 직접 호출
    const fullUrl = `${config.apiBaseUrl}/bank-verifications/micro-deposits/verify`;
    console.log('🔍 [API] 검증 전체 URL:', fullUrl);

    const response = await api.post<MicroDepositVerifyResponse>(
      fullUrl,
      requestData
    );

    console.log('✅ [API] 1원 송금 검증 응답:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ [API] 1원 송금 검증 실패:', error);
    throw error;
  }
};

/**
 * 1원 송금 상태 확인
 * 필요시 추가 구현
 */
export const checkMicroDepositStatus = async (txId: string) => {
  // TODO: 송금 상태 확인 API가 있다면 여기에 구현
  console.log('🔍 [API] 송금 상태 확인:', txId);
};
