/**
 * 시간 표시 유틸리티 함수
 *
 * 규칙:
 * - 1시간 미만: '방금 전'
 * - 1-6시간: '1시간 전', '2시간 전', ..., '6시간 전'
 * - 당일 (7시간 이상): '오늘'
 * - 1-7일 전: '1일 전', '2일 전', ..., '7일 전'
 * - 8일 이상: 'YYYY.MM.DD' 형식
 */

/**
 * 생성 시간을 기준으로 상대적 시간 문자열을 반환
 * @param createdAt ISO 8601 형식의 생성 시간 문자열
 * @returns 상대적 시간 표시 문자열
 */
export const getTimeAgo = (createdAt: string): string => {
  try {
    const now = new Date();
    const created = new Date(createdAt);

    // 유효하지 않은 날짜인 경우
    if (isNaN(created.getTime())) {
      console.warn('Invalid date format:', createdAt);
      return '시간 정보 없음';
    }

    const diffMs = now.getTime() - created.getTime();

    // 음수인 경우 (미래 시간)
    if (diffMs < 0) {
      return '방금 전';
    }

    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    // 1시간 미만
    if (diffHours < 1) {
      return '방금 전';
    }

    // 1-6시간
    if (diffHours <= 6) {
      return `${diffHours}시간 전`;
    }

    // 당일인지 확인 (같은 날짜)
    const nowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const createdDate = new Date(
      created.getFullYear(),
      created.getMonth(),
      created.getDate()
    );
    const daysDiff = Math.floor(
      (nowDate.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    // 당일 (7시간 이상)
    if (daysDiff === 0) {
      return '오늘';
    }

    // 1-7일 전
    if (daysDiff <= 7) {
      return `${daysDiff}일 전`;
    }

    // 8일 이상 - YYYY.MM.DD 형식
    return created
      .toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      })
      .replace(/\//g, '.');
  } catch (error) {
    console.error('Error calculating time ago:', error);
    return '시간 정보 없음';
  }
};

/**
 * 테스트용 함수 - 다양한 시간 케이스 확인
 */
export const testTimeAgo = () => {
  const now = new Date();

  const testCases = [
    // 30분 전
    new Date(now.getTime() - 30 * 60 * 1000),
    // 2시간 전
    new Date(now.getTime() - 2 * 60 * 60 * 1000),
    // 5시간 전
    new Date(now.getTime() - 5 * 60 * 60 * 1000),
    // 10시간 전 (오늘)
    new Date(now.getTime() - 10 * 60 * 60 * 1000),
    // 2일 전
    new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
    // 5일 전
    new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
    // 10일 전
    new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
  ];

  console.log('=== Time Ago Test Results ===');
  testCases.forEach((testDate, index) => {
    const result = getTimeAgo(testDate.toISOString());
    console.log(`Case ${index + 1}: ${testDate.toISOString()} → "${result}"`);
  });
};

