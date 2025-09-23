import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import Colors from '@/constants/Theme';
import Logo from '@/components/Logo';
import AppText from '@/components/AppText';
import { useAuth } from '@/stores/authStore';
import { useUser } from '@/stores/userStore';

const Text = AppText;

export default function SplashScreen() {
  const router = useRouter();
  const { isAuthenticated, accessToken } = useAuth();
  const { currentUser } = useUser();
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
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
        console.log('👤 [SPLASH] 사용자 정보:', {
          id: currentUser?.id,
          name: currentUser?.name,
          email: currentUser?.email,
        });
        console.log('🔑 [SPLASH] accessToken 길이:', accessToken?.length);
        console.log(
          '🔑 [SPLASH] accessToken 시작:',
          accessToken?.substring(0, 50)
        );
        console.log(
          '🔑 [SPLASH] accessToken 중간:',
          accessToken?.substring(50, 100)
        );
        console.log(
          '🔑 [SPLASH] accessToken 끝:',
          accessToken?.substring(accessToken.length - 50)
        );

        // 최소 2초는 스플래시 화면을 보여주기
        const minSplashTime = new Promise((resolve) =>
          setTimeout(resolve, 2000)
        );

        await minSplashTime;

        if (isAuthenticated && accessToken) {
          console.log('✅ [SPLASH] 로그인 상태 확인됨 - 메인 화면으로 이동');
          router.replace('/(tabs)');
        } else {
          console.log('❌ [SPLASH] 로그인되지 않음 - 로그인 화면으로 이동');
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
  }, [isAuthenticated, accessToken, router]);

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
  bottomText: {
    marginBottom: 16,
  },
  versionText: {},
});
