import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Animated, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import Colors from '@/constants/Theme';
import Logo from '@/components/Logo';
import AppText from '@/components/AppText';
import { useAuth } from '@/stores/authStore';
import { useUser } from '@/stores/userStore';
import { refreshToken } from '@/api/auth';

const Text = AppText;

export default function SplashScreen() {
  const router = useRouter();
  const {
    isAuthenticated,
    accessToken,
    refreshToken: storedRefreshToken,
    login,
    refreshAccessToken,
  } = useAuth();
  const { currentUser } = useUser();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [statusMessage, setStatusMessage] = useState(
    '로그인 상태를 확인하고 있습니다...'
  );
  const fadeAnim = new Animated.Value(0);
  const scaleAnim = new Animated.Value(0.8);

  useEffect(() => {
    // 애니메이션 시작
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();

    // 로그인 상태 확인 및 라우팅
    const checkAuthAndNavigate = async () => {
      try {
        console.log('🔍 [SPLASH] 로그인 상태 확인 시작');
        console.log('🔑 [SPLASH] isAuthenticated:', isAuthenticated);
        console.log('🔑 [SPLASH] accessToken 존재:', !!accessToken);
        console.log('🔑 [SPLASH] refreshToken 존재:', !!storedRefreshToken);
        console.log('👤 [SPLASH] 사용자 정보:', {
          id: currentUser?.id,
          name: currentUser?.name,
          email: currentUser?.email,
        });

        // 최소 2초는 스플래시 화면을 보여주기
        const minSplashTime = new Promise((resolve) =>
          setTimeout(resolve, 2000)
        );

        // 토큰 갱신 로직
        let shouldNavigateToMain = isAuthenticated && accessToken;

        // 액세스 토큰이 없지만 리프레시 토큰이 있는 경우 토큰 갱신 시도
        if (!accessToken && storedRefreshToken) {
          console.log(
            '🔄 [SPLASH] 액세스 토큰 없음, 리프레시 토큰으로 갱신 시도'
          );
          setStatusMessage('토큰을 갱신하고 있습니다...');

          try {
            const response = await refreshToken(storedRefreshToken);
            console.log('✅ [SPLASH] 토큰 갱신 성공:', response);

            if (response.data?.accessToken) {
              console.log('🔑 [SPLASH] 새로운 액세스 토큰 저장');
              setStatusMessage('로그인 완료! 메인 화면으로 이동합니다...');
              refreshAccessToken(response.data.accessToken);
              shouldNavigateToMain = true;
            }
          } catch (refreshError) {
            console.error('❌ [SPLASH] 토큰 갱신 실패:', refreshError);
            setStatusMessage('토큰이 만료되었습니다. 다시 로그인해주세요...');
            // 리프레시 토큰도 만료된 경우 로그인 화면으로
            shouldNavigateToMain = false;
          }
        } else if (shouldNavigateToMain) {
          setStatusMessage('로그인 확인 완료! 메인 화면으로 이동합니다...');
        }

        // 스플래시 최소 시간 대기
        await minSplashTime;

        if (shouldNavigateToMain) {
          console.log('✅ [SPLASH] 인증 완료 - 메인 화면으로 이동');
          router.replace('/(tabs)');
        } else {
          console.log('❌ [SPLASH] 인증 실패 - 로그인 화면으로 이동');
          router.replace('/login');
        }
      } catch (error) {
        console.error('❌ [SPLASH] 로그인 상태 확인 실패:', error);
        router.replace('/login');
      } finally {
        setIsCheckingAuth(false);
      }
    };

    checkAuthAndNavigate();
  }, [
    isAuthenticated,
    accessToken,
    storedRefreshToken,
    router,
    refreshAccessToken,
  ]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.logoContainer,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* 로고 */}
        <View style={styles.logoIcon}>
          <Logo size={120} variant="blue" />
        </View>

        {/* 앱 이름 */}
        <Text
          variant="display"
          weight="bold"
          align="center"
          style={styles.appName}
        >
          대여해영
        </Text>
        <Text
          variant="body"
          color="secondary"
          align="center"
          style={styles.appSubtitle}
        >
          이웃과 함께하는 스마트 대여
        </Text>
      </Animated.View>

      {/* 하단 텍스트 */}
      <Animated.View style={[styles.bottomContainer, { opacity: fadeAnim }]}>
        {isCheckingAuth && (
          <View style={styles.loadingSection}>
            <ActivityIndicator
              size="small"
              color={Colors.primary}
              style={styles.loadingIndicator}
            />
            <Text
              variant="body"
              color="secondary"
              align="center"
              style={styles.statusText}
            >
              {statusMessage}
            </Text>
          </View>
        )}
        <Text
          variant="caption"
          color="tertiary"
          align="center"
          style={styles.bottomText}
        >
          필요한 것은 빌리고, 남는 것은 빌려주고
        </Text>
        <Text
          variant="caption"
          color="tertiary"
          align="center"
          style={styles.versionText}
        >
          v1.0.0
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    backgroundColor: '#ffffff',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 80,
  },
  logoIcon: {
    marginBottom: 40,
  },
  appName: {
    marginBottom: 12,
    letterSpacing: -1.5,
  },
  appSubtitle: {
    marginBottom: 50,
    letterSpacing: 0.5,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 60,
    alignItems: 'center',
  },
  loadingSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  loadingIndicator: {
    marginBottom: 12,
  },
  statusText: {
    fontSize: 14,
    marginBottom: 4,
  },
  bottomText: {
    marginBottom: 16,
  },
  versionText: {},
});
