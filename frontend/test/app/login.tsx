import React from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import Colors from '@/constants/Theme';
import Logo from '@/components/Logo';
import Button from '@/components/Button';
import AppText from '@/components/AppText';
import Header from '@/components/Header';

const Text = AppText;

export default function LoginScreen() {
  const router = useRouter();

  const handleLogin = () => {
    // 실제 로그인 로직 없이 바로 메인으로 이동
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header title="대여해영" />
      <View style={styles.content}>
        {/* 로고 */}
        <View style={styles.logoContainer}>
          <Logo size={100} variant="blue" />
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
        </View>

        {/* 로그인 섹션 */}
        <View style={styles.loginSection}>
          <Text
            variant="title"
            weight="bold"
            align="center"
            style={styles.welcomeText}
          >
            환영합니다!
          </Text>
          <Text
            variant="body"
            color="secondary"
            align="center"
            style={styles.descriptionText}
          >
            가까운 이웃과 함께{'\n'}
            필요한 물건을 빌리고 빌려주세요
          </Text>

          {/* 로그인 버튼 */}
          <Button
            title="시작하기"
            onPress={handleLogin}
            variant="primary"
            size="large"
            fullWidth
          />

          {/* 소셜 로그인 버튼들 */}
          <View style={styles.socialButtons}>
            <Button
              title="📱 카카오톡으로 시작"
              onPress={() => router.push('/signup')}
              variant="social"
              size="medium"
              fullWidth
            />

            <Button
              title="🌐 구글로 시작"
              onPress={() => router.push('/signup')}
              variant="social"
              size="medium"
              fullWidth
              style={styles.googleButton}
            />
          </View>

          {/* 게스트 로그인 */}
          <Button
            title="둘러보기"
            onPress={handleLogin}
            variant="text"
            size="small"
          />
        </View>
      </View>

      {/* 하단 텍스트 */}
      <View style={styles.footer}>
        <Text
          variant="caption"
          color="tertiary"
          align="center"
          style={styles.footerText}
        >
          계속 진행하면 서비스 이용약관과{'\n'}
          개인정보처리방침에 동의하는 것으로 간주됩니다
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  appName: {
    marginTop: 20,
    marginBottom: 8,
    letterSpacing: -1,
  },
  appSubtitle: {},
  loginSection: {
    alignItems: 'center',
  },
  welcomeText: {
    marginBottom: 12,
  },
  descriptionText: {
    lineHeight: 24,
    marginBottom: 40,
  },
  socialButtons: {
    width: '100%',
    marginBottom: 20,
    gap: 12,
  },
  googleButton: {
    backgroundColor: '#ffffff',
  },
  footer: {
    paddingHorizontal: 32,
    paddingBottom: 40,
    alignItems: 'center',
  },
  footerText: {
    lineHeight: 18,
  },
});
