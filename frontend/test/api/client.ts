import axios from 'axios';
import config from '@/config/environment';
import { useAuthStore } from '@/stores/authStore';

// Axios 설정 확장
declare module 'axios' {
  export interface AxiosRequestConfig {
    skipAuth?: boolean;
  }
}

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
    const authHeader = String(config.headers.Authorization);
    const token = authHeader.replace('Bearer ', '');
    console.log('🔑 [INTERCEPTOR] Authorization 헤더 감지됨');
    console.log('🔑 [INTERCEPTOR] 토큰 길이:', token.length);
    console.log('🔑 [INTERCEPTOR] 요청 URL:', config.url);
    return config;
  }

  // skipAuth 옵션이 있으면 인증 건너뛰기
  if (config.skipAuth) {
    console.log(
      '🌐 [INTERCEPTOR] skipAuth 옵션으로 인증 건너뛰기:',
      config.url
    );
    return config;
  }

  // 인증이 필요없는 API들 (로그인, 회원가입 등)
  const publicAPIs = [
    '/signup',
    '/login',
    '/oauth',
    '/refresh',
    '/keys/register',
  ];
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
    console.log(
      '📦 [API RESPONSE] 에러 데이터:',
      JSON.stringify(error?.response?.data, null, 2)
    );
    console.log('🔧 [API RESPONSE] 에러 메시지:', error?.message);

    // 상세 에러 정보 출력
    if (error?.response) {
      console.log('🔍 [API RESPONSE] 상세 응답 정보:');
      console.log('  - 상태코드:', error.response.status);
      console.log('  - 상태텍스트:', error.response.statusText);
      console.log('  - 헤더:', JSON.stringify(error.response.headers, null, 2));
      console.log(
        '  - 응답 데이터 전체:',
        JSON.stringify(error.response.data, null, 2)
      );
      console.log('  - 요청 URL:', error.config?.url);
      console.log('  - 요청 메소드:', error.config?.method?.toUpperCase());
      console.log(
        '  - 요청 헤더:',
        JSON.stringify(error.config?.headers, null, 2)
      );
      console.log(
        '  - 요청 데이터:',
        JSON.stringify(error.config?.data, null, 2)
      );
    }

    if (error?.request && !error?.response) {
      console.log('📡 [API RESPONSE] 네트워크 에러 - 응답 없음');
      console.log('  - 요청 정보:', error.request);
    }

    if (!error?.request && !error?.response) {
      console.log('⚙️ [API RESPONSE] 설정 에러:', error?.message);
    }

    const { response } = error;
    const originalRequest = error.config;

    // 401 또는 500 에러 시 토큰 갱신 시도 (한 번만)
    if (
      (response?.status === 401 || response?.status === 500) &&
      !originalRequest._retry
    ) {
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
        // 토큰 갱신 요청 (순환 참조 방지를 위해 직접 fetch 사용)
        const { refreshToken } = useAuthStore.getState();
        if (!refreshToken) {
          throw new Error('No refresh token available');
        }

        // 토큰 갱신 API 호출 (직접 fetch 사용하여 순환 참조 방지)
        console.log('🔄 [TOKEN REFRESH] 토큰 갱신 시작');
        console.log(
          '🔄 [TOKEN REFRESH] 리프레시 토큰:',
          refreshToken ? '있음' : '없음'
        );

        const response = await fetch(`${config.apiUrl}/v1/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            refresh_token: refreshToken,
          },
        });

        if (!response.ok) {
          throw new Error(`토큰 리프레시 실패: ${response.status}`);
        }

        const responseData = await response.json();
        console.log('✅ [TOKEN REFRESH] 토큰 갱신 성공');
        console.log('📦 [TOKEN REFRESH] 응답 데이터:', responseData);

        const { accessToken: newAccessToken } = responseData.data;
        useAuthStore.getState().refreshAccessToken(newAccessToken);

        // refreshToken은 HttpOnly 쿠키로 전송되므로 별도 처리 불필요
        console.log('✅ [TOKEN REFRESH] accessToken 갱신 완료');

        // 원래 요청에 새 토큰 적용
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

        processQueue(null);

        // 원래 요청 재시도
        return api(originalRequest);
      } catch (err) {
        processQueue(err);

        // 토큰 갱신 실패 시 로그아웃 처리
        try {
          console.log('🔄 [TOKEN REFRESH] 토큰 갱신 실패 - 로그아웃 처리');
          await useAuthStore.getState().logout();
        } catch (logoutError) {
          console.warn('⚠️ [TOKEN REFRESH] 로그아웃 처리 실패:', logoutError);
        }

        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
