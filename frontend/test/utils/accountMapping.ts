/**
 * 테스트용 계좌번호-userKey 매핑
 * 실제 서비스에서는 백엔드 API에서 가져와야 함
 */

export interface TestAccount {
  userId: string;
  userKey: string;
  accountNo: string;
  bankCode: string;
  userName: string;
  role: string;
}

// 테스트 계정 정보 (제공된 3개 계좌번호 기준)
export const TEST_ACCOUNTS: TestAccount[] = [
  {
    userId: 'user@ssafy.co.kr',
    userKey: '62ac7f9a-e3d9-498f-9509-193c9f5ad89c',
    accountNo: '0018494690545870',
    bankCode: '001',
    userName: '테스트사용자1',
    role: '대여자',
  },
  {
    userId: 'user22@ssafy.co.kr',
    userKey: '2684d655-d353-4a87-89f2-e0008db2adc9',
    accountNo: '0017432703013317',
    bankCode: '001',
    userName: '테스트사용자2',
    role: '대여자',
  },
  {
    userId: 'user33@ssafy.co.kr',
    userKey: '58b3c9f8-4f57-4e38-98bb-75283d928360',
    accountNo: '0016304022571077',
    bankCode: '001',
    userName: '길태은',
    role: '회원가입용',
  },
];

/**
 * 계좌번호로 userKey 찾기
 * @param accountNumber 계좌번호
 * @returns userKey 또는 기본값
 */
export const getUserKeyByAccountNumber = (accountNumber: string): string => {
  const account = TEST_ACCOUNTS.find((acc) => acc.accountNo === accountNumber);

  if (account) {
    console.log(
      `✅ [ACCOUNT MAPPING] 계좌번호 ${accountNumber} → userKey: ${account.userKey} (${account.userName})`
    );
    return account.userKey;
  }

  console.warn(
    `⚠️ [ACCOUNT MAPPING] 계좌번호 ${accountNumber}에 대한 userKey를 찾을 수 없음, 기본값 사용`
  );
  // 기본값으로 user33 userKey 사용
  return '58b3c9f8-4f57-4e38-98bb-75283d928360';
};

/**
 * 계좌번호로 전체 계정 정보 찾기
 * @param accountNumber 계좌번호
 * @returns 계정 정보 또는 null
 */
export const getAccountInfo = (accountNumber: string): TestAccount | null => {
  const account = TEST_ACCOUNTS.find((acc) => acc.accountNo === accountNumber);

  if (account) {
    console.log(`✅ [ACCOUNT MAPPING] 계좌 정보 조회:`, account);
    return account;
  }

  console.warn(
    `⚠️ [ACCOUNT MAPPING] 계좌번호 ${accountNumber}에 대한 정보를 찾을 수 없음`
  );
  return null;
};

/**
 * userKey로 계정 정보 찾기
 * @param userKey 사용자 키
 * @returns 계정 정보 또는 null
 */
export const getAccountInfoByUserKey = (
  userKey: string
): TestAccount | null => {
  const account = TEST_ACCOUNTS.find((acc) => acc.userKey === userKey);

  if (account) {
    console.log(`✅ [ACCOUNT MAPPING] userKey로 계좌 정보 조회:`, account);
    return account;
  }

  console.warn(
    `⚠️ [ACCOUNT MAPPING] userKey ${userKey}에 대한 정보를 찾을 수 없음`
  );
  return null;
};

/**
 * 모든 테스트 계정 목록 반환
 * @returns 테스트 계정 배열
 */
export const getAllTestAccounts = (): TestAccount[] => {
  return TEST_ACCOUNTS;
};
