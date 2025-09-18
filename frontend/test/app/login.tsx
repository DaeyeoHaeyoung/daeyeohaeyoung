import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  Modal,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import * as Linking from 'expo-linking';
import Colors from '@/constants/Theme';
import Logo from '@/components/Logo';
import Button from '@/components/Button';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
import { useAuth } from '@/stores/authStore';
import config from '@/config/environment';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Text = AppText;

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [showWebView, setShowWebView] = useState(false);

  // 딥링크 처리
  useEffect(() => {
    const handleDeepLink = async (url: string) => {
      console.log('딥링크 수신:', url);

      if (url.includes('daeyeohaeyoung://login/success')) {
        // 로그인 성공 - 토큰 추출
        const urlObj = new URL(url);
        const accessToken = urlObj.searchParams.get('access_token');
        const refreshToken = urlObj.searchParams.get('refresh_token');

        if (accessToken && refreshToken) {
          console.log('✅ 토큰 수신 성공');
          login(accessToken, refreshToken);
          router.replace('/(tabs)');
        }
        setShowWebView(false);
      } else if (url.includes('daeyeohaeyoung://login/signup')) {
        // 회원가입 필요 - temp_token 추출
        const urlObj = new URL(url);
        const tempToken = urlObj.searchParams.get('temp_token');

        if (tempToken) {
          console.log(
            '📝 회원가입 필요, temp_token 저장:',
            tempToken.substring(0, 20) + '...'
          );
          await AsyncStorage.setItem('temp_token', tempToken);
        }

        setShowWebView(false);
        router.push('/signup');
      }
    };

    // 딥링크 이벤트 리스너 등록
    const subscription = Linking.addEventListener('url', (event) => {
      handleDeepLink(event.url);
    });

    // 앱이 딥링크로 시작된 경우 처리
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink(url);
      }
    });

    return () => {
      subscription?.remove();
    };
  }, [login, router]);

  const handleLogin = () => {
    // 실제 로그인 로직 없이 바로 메인으로 이동 (임시)
    router.replace('/(tabs)');
  };

  const handleKakaoLogin = () => {
    setShowWebView(true);
  };

  const handleWebViewNavigationStateChange = async (navState: any) => {
    const { url } = navState;
    console.log('WebView URL:', url);

    // 로그인 성공 후 리디렉션 URL 체크
    if (
      url.includes('localhost:3000') ||
      url.includes('j13b208.p.ssafy.io:3000')
    ) {
      console.log('✅ 로그인 성공 URL 감지:', url);

      // URL에서 직접 토큰 추출 시도
      try {
        const urlObj = new URL(url);
        const accessToken = urlObj.searchParams.get('access_token');
        const refreshToken = urlObj.searchParams.get('refresh_token');

        if (accessToken && refreshToken) {
          console.log('✅ URL에서 로그인 토큰 추출 성공');
          login(accessToken, refreshToken);
          setShowWebView(false);
          router.replace('/(tabs)');
          return;
        }
      } catch (error) {
        console.error('URL 파싱 실패:', error);
      }

      // URL에 토큰이 없으면 회원가입으로 간주
      console.log('📝 토큰이 없어 회원가입으로 이동');
      setShowWebView(false);
      router.push('/signup');
    }

    // 회원가입 페이지로 리디렉션된 경우
    if (url.includes('/signup')) {
      console.log('📝 회원가입 페이지로 이동... URL:', url);
      setShowWebView(false);

      // URL에서 temp_token 추출 시도
      try {
        const urlObj = new URL(url);
        const tempToken = urlObj.searchParams.get('temp_token');
        if (tempToken) {
          console.log(
            '📝 URL에서 temp_token 추출:',
            tempToken.substring(0, 20) + '...'
          );
          await AsyncStorage.setItem('temp_token', tempToken);
        }
      } catch (error) {
        console.error('URL 파싱 실패:', error);
      }

      router.push('/signup');
    }

    // 에러 처리
    if (url.includes('error')) {
      setShowWebView(false);
      console.error('OAuth 로그인 에러');
    }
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

          {/* 로그인 버튼들 */}
          <View style={styles.socialButtons}>
            <TouchableOpacity
              onPress={handleKakaoLogin}
              style={styles.kakaoButton}
              activeOpacity={0.8}
            >
              <Image
                source={require('@/assets/images/kakao_login_medium_wide.png')}
                style={styles.kakaoImage}
                resizeMode="contain"
              />
            </TouchableOpacity>

            <Button
              title="🔧 개발자 로그인"
              onPress={handleLogin}
              variant="secondary"
              size="large"
              fullWidth
              style={styles.devButton}
            />
          </View>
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

      {/* 카카오 로그인 WebView 모달 */}
      <Modal
        visible={showWebView}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={{ flex: 1 }}>
          <View style={styles.webViewHeader}>
            <Button
              title="✕ 닫기"
              onPress={() => setShowWebView(false)}
              variant="text"
              size="small"
            />
          </View>
          <WebView
            source={{
              uri: `${config.apiBaseUrl}/oauth2/authorization/kakao`,
            }}
            onNavigationStateChange={handleWebViewNavigationStateChange}
            onMessage={(event) => {
              console.log('WebView 메시지:', event.nativeEvent.data);
            }}
            injectedJavaScript={`
              // 간단한 페이지 로드 확인
              console.log('WebView 페이지 로드됨:', window.location.href);
              true;
            `}
            startInLoadingState={true}
            javaScriptEnabled={true}
            domStorageEnabled={true}
          />
        </SafeAreaView>
      </Modal>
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
  kakaoButton: {
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
  },
  kakaoImage: {
    width: '100%',
    height: 48,
  },
  devButton: {
    marginTop: 8,
  },
  footer: {
    paddingHorizontal: 32,
    paddingBottom: 40,
    alignItems: 'center',
  },
  footerText: {
    lineHeight: 18,
  },
  webViewHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
});
