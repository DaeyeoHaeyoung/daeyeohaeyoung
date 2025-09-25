/**
 * 기본 계약서 템플릿
 * 판매자가 입력한 조건으로 표준화된 계약서 JSON 생성
 */

export interface ContractData {
  itemId: number;
  dueAt: string;
  dailyRentAmount: number;
  lateFeeAmt: number;
  damageCompAmount: number;
  sellerId: number;
  imageKey?: string;
}

export interface StandardContract {
  rentalId?: number;
  itemId: number;
  sellerId: number;
  renterId?: number;
  status: 'PENDING_SIGN' | 'ACTIVE' | 'COMPLETED';
  dueAt: string;
  dailyRentAmount: number;
  lateFeeAmt: number;
  damageCompAmount: number;
  createdAt: string;
  signImage?: {
    key: string;
    checksumSHA256?: string;
  };
  terms: {
    late_fee_policy: string;
    damage_compensation_policy: string;
    return_policy: string;
    cancellation_policy: string;
  };
}

/**
 * 판매자 입력 데이터로 표준 계약서 생성
 */
export const createStandardContract = (
  contractData: ContractData
): StandardContract => {
  return {
    itemId: contractData.itemId,
    sellerId: contractData.sellerId,
    status: 'PENDING_SIGN',
    dueAt: contractData.dueAt,
    dailyRentAmount: contractData.dailyRentAmount,
    lateFeeAmt: contractData.lateFeeAmt,
    damageCompAmount: contractData.damageCompAmount,
    createdAt: new Date().toISOString(),
    signImage: contractData.imageKey
      ? {
          key: contractData.imageKey,
        }
      : undefined,
    terms: {
      late_fee_policy: `반납일 지연 시 일일 ${contractData.lateFeeAmt.toLocaleString()}원의 연체료가 부과됩니다.`,
      damage_compensation_policy: `물품 파손 시 최대 ${contractData.damageCompAmount.toLocaleString()}원의 보상금이 청구될 수 있습니다.`,
      return_policy: `반납일: ${new Date(contractData.dueAt).toLocaleDateString(
        'ko-KR'
      )}까지 원래 상태로 반납해주세요.`,
      cancellation_policy:
        '계약 성립 후 취소 시 플랫폼 정책에 따라 수수료가 부과될 수 있습니다.',
    },
  };
};

/**
 * 계약서를 정규화된 JSON으로 변환 (서명용)
 */
export const contractToCanonicalJson = (contract: StandardContract): string => {
  // 서명에 포함될 필드만 선별 (불필요한 UI 데이터 제외)
  const signaturePayload = {
    itemId: contract.itemId,
    sellerId: contract.sellerId,
    renterId: contract.renterId || null,
    dueAt: contract.dueAt,
    dailyRentAmount: contract.dailyRentAmount,
    lateFeeAmt: contract.lateFeeAmt,
    damageCompAmount: contract.damageCompAmount,
    terms: contract.terms,
    createdAt: contract.createdAt,
  };

  // 키 정렬하여 정규화 (JSON Canonicalization Scheme 간소화 버전)
  return JSON.stringify(signaturePayload, Object.keys(signaturePayload).sort());
};

/**
 * 표준 계약 조건 검증
 */
export const validateContractData = (data: Partial<ContractData>): string[] => {
  const errors: string[] = [];

  if (!data.itemId || data.itemId <= 0) {
    errors.push('물품 ID가 유효하지 않습니다.');
  }

  if (!data.dueAt || new Date(data.dueAt) <= new Date()) {
    errors.push('반납일은 현재 시점보다 미래여야 합니다.');
  }

  if (!data.dailyRentAmount || data.dailyRentAmount <= 0) {
    errors.push('대여료는 0보다 커야 합니다.');
  }

  if (data.lateFeeAmt && data.lateFeeAmt < 0) {
    errors.push('연체료는 0 이상이어야 합니다.');
  }

  if (!data.damageCompAmount || data.damageCompAmount <= 0) {
    errors.push('파손보상금은 0보다 커야 합니다.');
  }

  if (!data.sellerId || data.sellerId <= 0) {
    errors.push('판매자 ID가 유효하지 않습니다.');
  }

  return errors;
};

/**
 * 기본 계약 조건값
 */
export const DEFAULT_CONTRACT_VALUES = {
  dailyRentAmount: 10000,
  lateFeeAmt: 2000,
  damageCompAmount: 300000,
  rentalDays: 1,
};
