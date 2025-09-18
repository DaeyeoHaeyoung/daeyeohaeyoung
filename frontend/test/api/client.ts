import axios from 'axios';
import config from '@/config/environment';

export const api = axios.create({
  baseURL: config.apiUrl,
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

// 요청 인터셉터 (토큰이 필요한 API에만 자동 토큰 추가)
api.interceptors.request.use(async (config) => {
  console.log(
    '🚀 [API REQUEST] 요청 시작:',
    config.method?.toUpperCase(),
    config.url
  );
  console.log('📦 [API REQUEST] 요청 데이터:', config.data);
  console.log('🔧 [API REQUEST] 요청 헤더:', config.headers);

  // 이미 Authorization 헤더가 있으면 건너뛰기 (수동 설정)
  if (config.headers.Authorization) {
    const token = config.headers.Authorization.replace('Bearer ', '');
    console.log('🔑 [INTERCEPTOR] Authorization 헤더 감지됨');
    console.log('🔑 [INTERCEPTOR] 토큰 길이:', token.length);
    console.log('🔑 [INTERCEPTOR] 요청 URL:', config.url);
    return config;
  }

  // 인증이 필요없는 API들 (로그인, 회원가입 등)
  const publicAPIs = ['/signup', '/login', '/oauth', '/refresh'];
  const isPublicAPI = publicAPIs.some((path) => config.url?.includes(path));

  // 로그아웃 API는 수동으로 토큰을 추가하므로 인터셉터에서 제외
  const isLogoutAPI = config.url?.includes('/logout');

  if (isPublicAPI) {
    console.log('🌐 [INTERCEPTOR] 공개 API 요청:', config.url);
    return config;
  }

  if (isLogoutAPI) {
    console.log(
      '🚪 [INTERCEPTOR] 로그아웃 API 요청 (수동 토큰 추가):',
      config.url
    );
    return config;
  }

  // 일반 API에는 자동으로 accessToken 추가
  try {
    const { useAuthStore } = await import('@/stores/authStore');
    const { accessToken } = useAuthStore.getState();

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
      console.log(
        '🔑 [INTERCEPTOR] 자동 토큰 추가:',
        accessToken.substring(0, 20) + '...'
      );
    } else {
      console.log('❌ [INTERCEPTOR] accessToken이 없음');
    }
  } catch (error) {
    console.warn('❌ [INTERCEPTOR] auth store 로드 실패:', error);
  }

  return config;
});

// 응답 인터셉터
api.interceptors.response.use(
  (res) => {
    console.log('✅ [API RESPONSE] 응답 성공:', res.status, res.config.url);
    console.log('📦 [API RESPONSE] 응답 데이터:', res.data);
    return res;
  },
  async (error) => {
    console.log(
      '❌ [API RESPONSE] 응답 에러:',
      error?.response?.status,
      error?.config?.url
    );
    console.log('📦 [API RESPONSE] 에러 데이터:', error?.response?.data);
    console.log('🔧 [API RESPONSE] 에러 메시지:', error?.message);

    const { response } = error;
    const originalRequest = error.config;

    if (response?.status === 401 && !originalRequest._retry) {
      if (
        originalRequest.url?.includes('/auth/refresh') ||
        originalRequest.url?.includes('/auth/logout')
      ) {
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
        const { useAuthStore } = await import('@/stores/authStore');
        const { refreshToken } = useAuthStore.getState();
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        // 토큰 갱신 API 호출
        console.log('🔄 [TOKEN REFRESH] 토큰 갱신 시작');
        const response = await api.post('/v1/auth/refresh', null, {
          headers: {
            refresh_token: refreshToken,
          },
        });
        console.log('✅ [TOKEN REFRESH] 토큰 갱신 성공');

        const { accessToken: newAccessToken } = response.data.data;
        useAuthStore.getState().refreshAccessToken(newAccessToken);

        processQueue(null);

        // 원래 요청 재시도
        return api(originalRequest);
      } catch (err) {
        processQueue(err);

        try {
          const { useAuthStore } = await import('@/stores/authStore');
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
