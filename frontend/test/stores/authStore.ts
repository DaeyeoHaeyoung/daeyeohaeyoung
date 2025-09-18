import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { postRequest } from '@/api/requests';

export interface AuthState {
  isAuthenticated: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  login: (accessToken: string, refreshToken: string) => void;
  logout: () => Promise<void>;
  refreshAccessToken: (newAccessToken: string) => void;
  refreshTokens: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      accessToken: null,
      refreshToken: null,

      login: (accessToken: string, refreshToken: string) => {
        set({
          isAuthenticated: true,
          accessToken,
          refreshToken,
        });
      },

      logout: async () => {
        try {
          // 백엔드 로그아웃 API 호출
          await postRequest('/v1/auth/logout');
          console.log('✅ 서버 로그아웃 성공');
        } catch (error) {
          console.warn(
            '⚠️ 서버 로그아웃 실패 (로컬 토큰은 삭제됨):',
            error?.message || error
          );
        } finally {
          // API 호출 성공/실패와 관계없이 로컬 토큰 삭제
          set({
            isAuthenticated: false,
            accessToken: null,
            refreshToken: null,
          });
          console.log('✅ 로컬 토큰 삭제 완료');
        }
      },

      refreshAccessToken: (newAccessToken: string) => {
        set({ accessToken: newAccessToken });
      },

      refreshTokens: async () => {
        try {
          const response = await postRequest<{ accessToken: string }>(
            '/v1/auth/refresh'
          );
          set({ accessToken: response.accessToken });
        } catch (error) {
          console.error('토큰 재발급 실패:', error);
          // 토큰 재발급 실패시 로그아웃 처리
          set({
            isAuthenticated: false,
            accessToken: null,
            refreshToken: null,
          });
          throw error;
        }
      },
    }),
    {
      name: 'auth-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export const useAuth = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const refreshToken = useAuthStore((state) => state.refreshToken);
  const login = useAuthStore((state) => state.login);
  const logout = useAuthStore((state) => state.logout);
  const refreshAccessToken = useAuthStore((state) => state.refreshAccessToken);

  return {
    isAuthenticated,
    accessToken,
    refreshToken,
    login,
    logout,
    refreshAccessToken,
  };
};
