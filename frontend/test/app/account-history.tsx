import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';

export default function AccountHistoryScreen() {
  const router = useRouter();

  useEffect(() => {
    // 계좌조회(상세) 페이지로 리다이렉트
    router.replace('/account-inquiry');
  }, []);

  return null;
}
