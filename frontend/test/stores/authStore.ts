import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteKeyPair } from '@/utils/crypto';
import config from '@/config/environment';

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
    (set, get) => ({
      isAuthenticated: false,
      accessToken: null,
      refreshToken: null,

      login: (accessToken: string, refreshToken: string) => {
        // accessToken 전체 출력
        console.log('🔑 [AUTH STORE] accessToken 전체:', accessToken);

        set({
          isAuthenticated: true,
          accessToken,
          refreshToken,
        });
      },

      logout: async () => {
        // API 호출 전에 현재 토큰을 미리 저장
        const currentState = get();
        const currentAccessToken = currentState.accessToken;
        const currentRefreshToken = currentState.refreshToken;

        console.log('🚪 [LOGOUT] 로그아웃 시작');
        console.log(
          '🔑 [LOGOUT] 현재 accessToken:',
          currentAccessToken
            ? `${currentAccessToken.substring(0, 20)}...`
            : '없음'
        );
        console.log(
          '🔑 [LOGOUT] 현재 refreshToken:',
          currentRefreshToken
            ? `${currentRefreshToken.substring(0, 20)}...`
            : '없음'
        );

        try {
          if (currentAccessToken) {
            console.log('🌐 [LOGOUT] 서버 로그아웃 API 호출 시작');

            // 직접 fetch를 사용하여 순환 참조 방지
            const response = await fetch(`${config.apiUrl}/v1/auth/logout`, {
              method: 'DELETE',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${currentAccessToken}`,
                refresh_token: currentRefreshToken || '',
              },
            });

            if (response.ok) {
              console.log('✅ [LOGOUT] 서버 로그아웃 성공');
            } else {
              console.warn('⚠️ [LOGOUT] 서버 로그아웃 실패:', response.status);
            }
          } else {
            console.log('⚠️ [LOGOUT] 토큰이 없어서 서버 로그아웃 건너뜀');
          }
        } catch (error) {
          console.warn(
            '⚠️ [LOGOUT] 서버 로그아웃 실패 (로컬 토큰은 삭제됨):',
            error?.message || error
          );
        } finally {
          // API 호출 성공/실패와 관계없이 로컬 토큰 삭제
          console.log('🗑️ [LOGOUT] 로컬 토큰 삭제 시작');
          set({
            isAuthenticated: false,
            accessToken: null,
            refreshToken: null,
          });
          console.log('✅ [LOGOUT] 로컬 토큰 삭제 완료');

          // 전자서명 키쌍도 삭제
          try {
            console.log('🔐 [LOGOUT] 전자서명 키쌍 삭제 시작');
            await deleteKeyPair();
            console.log('✅ [LOGOUT] 전자서명 키쌍 삭제 완료');
          } catch (error) {
            console.warn('⚠️ [LOGOUT] 전자서명 키쌍 삭제 실패:', error);
          }

          // 사용자 정보도 삭제 (userStore는 별도 persist이므로 직접 삭제)
          try {
            console.log('👤 [LOGOUT] 사용자 정보 삭제 시작');
            await AsyncStorage.removeItem('user-store');
            console.log('✅ [LOGOUT] 사용자 정보 삭제 완료');
          } catch (error) {
            console.warn('⚠️ [LOGOUT] 사용자 정보 삭제 실패:', error);
          }
        }
      },

      refreshAccessToken: (newAccessToken: string) => {
        console.log(
          '🔄 [AUTH STORE] accessToken 갱신:',
          newAccessToken.substring(0, 20) + '...'
        );
        set({ accessToken: newAccessToken });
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
