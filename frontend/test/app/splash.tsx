import React, { useEffect } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import Colors from '@/constants/Theme';
import Logo from '@/components/Logo';
import AppText from '@/components/AppText';

const Text = AppText;

export default function SplashScreen() {
  const router = useRouter();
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

    // 3초 후 로그인 화면으로 이동
    const timer = setTimeout(() => {
      router.replace('/login');
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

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
