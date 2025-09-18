import axios from 'axios';
import { useAuthStore } from '@/stores/authStore';
import Constants from 'expo-constants';

// React Native 환경에 맞는 baseURL 설정
const BASE_URL =
  Constants.expoConfig?.extra?.apiUrl || 'http://localhost:8080/api';

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 갱신 중인지 확인하는 플래그
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (error?: any) => void;
}> = [];

const processQueue = (error: any) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve();
    }
  });
  failedQueue = [];
};

// 요청 인터셉터
api.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

// 응답 인터셉터
api.interceptors.response.use(
  (res) => {
    return res;
  },
  async (error) => {
    const { response } = error;
    const originalRequest = error.config;

    if (response?.status === 401 && !originalRequest._retry) {
      if (originalRequest.url?.includes('/auth/refresh')) {
        return Promise.reject(error);
      }

      // 이미 갱신 중이면 대기열에 추가
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => api(originalRequest))
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // 토큰 갱신 요청 (실제 구현 필요)
        const { refreshToken } = useAuthStore.getState();
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        // TODO: 실제 토큰 갱신 API 호출
        // const response = await axios.post('/auth/refresh', { refreshToken });
        // useAuthStore.getState().refreshAccessToken(response.data.accessToken);

        processQueue(null);

        // 원래 요청 재시도
        return api(originalRequest);
      } catch (err) {
        processQueue(err);

        try {
          useAuthStore.getState().logout();
        } catch {
          // logout 에러는 무시
        }

        // React Native에서는 라우터를 사용하여 로그인 페이지로 이동
        // 이 부분은 실제 사용하는 라우터에 맞게 수정 필요
        // 예: router.replace('/login');
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
