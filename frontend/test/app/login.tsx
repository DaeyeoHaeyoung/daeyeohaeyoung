import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  SafeAreaView,
  Modal,
  TouchableOpacity,
  Image,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import * as Linking from 'expo-linking';
import Colors from '@/constants/Theme';
import Logo from '@/components/Logo';
import Button from '@/components/Button';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
import Input from '@/components/Input';
import { useAuth } from '@/stores/authStore';
import { useUser } from '@/stores/userStore';
import config from '@/config/environment';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { postRequest } from '@/api/requests';

const Text = AppText;

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const { updateUser } = useUser();
  const [showWebView, setShowWebView] = useState(false);
  const [userId, setUserId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  // 딥링크 처리
  useEffect(() => {
    const handleDeepLink = async (url: string) => {
      console.log('🔗 [DEEPLINK] 딥링크 수신:', url);

      if (url.includes('daeyeohaeyoung://login/success')) {
        console.log('✅ [DEEPLINK] 로그인 성공 딥링크 감지');
        // 로그인 성공 - 토큰 추출
        try {
          const urlObj = new URL(url);
          const accessToken = urlObj.searchParams.get('access_token');
          const refreshToken = urlObj.searchParams.get('refresh_token');

          console.log(
            '🔑 [DEEPLINK] 추출된 accessToken:',
            accessToken ? `${accessToken.substring(0, 20)}...` : '없음'
          );
          console.log(
            '🔑 [DEEPLINK] 추출된 refreshToken:',
            refreshToken ? `${refreshToken.substring(0, 20)}...` : '없음'
          );

          if (accessToken && refreshToken) {
            console.log('✅ [DEEPLINK] 토큰 수신 성공');
            console.log('💾 [DEEPLINK] 토큰 저장 시작');
            login(accessToken, refreshToken);
            console.log('✅ [DEEPLINK] 토큰 저장 완료');
            console.log('🏠 [DEEPLINK] 메인 화면으로 이동');
            router.replace('/(tabs)');
          } else {
            console.log('❌ [DEEPLINK] 토큰이 없음');
          }
        } catch (error) {
          console.error('❌ [DEEPLINK] URL 파싱 실패:', error);
        }
        setShowWebView(false);
      } else if (url.includes('daeyeohaeyoung://login/signup')) {
        console.log('📝 [DEEPLINK] 회원가입 필요 딥링크 감지');
        // 회원가입 필요 - temp_token 추출
        try {
          const urlObj = new URL(url);
          const tempToken = urlObj.searchParams.get('temp_token');

          if (tempToken) {
            console.log(
              '📝 [DEEPLINK] 회원가입 필요, temp_token 저장:',
              tempToken.substring(0, 20) + '...'
            );
            await AsyncStorage.setItem('temp_token', tempToken);
            console.log('💾 [DEEPLINK] temp_token 저장 완료');
          } else {
            console.log('❌ [DEEPLINK] temp_token이 없음');
          }
        } catch (error) {
          console.error('❌ [DEEPLINK] URL 파싱 실패:', error);
        }

        setShowWebView(false);
        console.log('📝 [DEEPLINK] 회원가입 화면으로 이동');
        router.push('/signup');
      } else if (url.includes('exp://')) {
        console.log('📱 [DEEPLINK] Expo 개발 서버 딥링크:', url);
        // Expo 개발 서버 딥링크는 무시
      } else {
        console.log('❓ [DEEPLINK] 알 수 없는 딥링크:', url);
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

  const handleDevLogin = async () => {
    console.log('🚀 [DEV LOGIN] 시작 - 입력된 userId:', userId);

    if (!userId.trim()) {
      console.log('❌ [DEV LOGIN] userId가 비어있음');
      Alert.alert('오류', '사용자 ID를 입력해주세요.');
      return;
    }

    const userIdNumber = parseInt(userId);
    console.log('🔢 [DEV LOGIN] 파싱된 userId:', userIdNumber);

    if (isNaN(userIdNumber) || userIdNumber <= 0) {
      console.log('❌ [DEV LOGIN] 유효하지 않은 userId:', userIdNumber);
      Alert.alert('오류', '올바른 사용자 ID를 입력해주세요.');
      return;
    }

    setIsLoading(true);
    console.log('⏳ [DEV LOGIN] 로딩 상태 시작');

    try {
      console.log('🔧 [DEV LOGIN] API 호출 시작');
      console.log(
        '🌐 [DEV LOGIN] API URL:',
        `${config.apiUrl}/v1/auth/login?userId=${userIdNumber}`
      );
      console.log('🔧 [DEV LOGIN] config.apiUrl:', config.apiUrl);
      console.log('🔧 [DEV LOGIN] config.apiBaseUrl:', config.apiBaseUrl);

      const response = await postRequest<{
        code: string;
        data: {
          accessToken: string;
          refreshToken: string;
        };
        message: string;
      }>(`/v1/auth/login?userId=${userIdNumber}`);

      console.log('✅ [DEV LOGIN] API 응답 성공:', response);
      console.log(
        '🔑 [DEV LOGIN] accessToken 길이:',
        response.data?.accessToken?.length
      );
      console.log(
        '🔑 [DEV LOGIN] refreshToken 길이:',
        response.data?.refreshToken?.length
      );

      // 토큰 저장
      console.log('💾 [DEV LOGIN] 토큰 저장 시작');
      login(response.data.accessToken, response.data.refreshToken);
      console.log('✅ [DEV LOGIN] 토큰 저장 완료');

      // 사용자 정보 업데이트 (개발자 로그인용)
      console.log('👤 [DEV LOGIN] 사용자 정보 업데이트 시작');
      updateUser({
        id: userIdNumber,
        name: `사용자 ${userIdNumber}`,
        email: `user${userIdNumber}@example.com`,
        profileImage:
          'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=200',
        role: 'USER',
        location: '서울시 강남구',
        joinDate: '2023.03',
        rating: 4.5,
        reviewCount: 10,
        accountNumber: `${userIdNumber}234-56-789012 (국민은행)`,
      });
      console.log('✅ [DEV LOGIN] 사용자 정보 업데이트 완료');

      // 메인 화면으로 이동
      console.log('🏠 [DEV LOGIN] 메인 화면으로 이동');
      router.replace('/(tabs)');
    } catch (error: any) {
      console.error('❌ [DEV LOGIN] 로그인 실패:', error);
      console.error('❌ [DEV LOGIN] 에러 타입:', typeof error);
      console.error('❌ [DEV LOGIN] 에러 메시지:', error?.message);
      console.error('❌ [DEV LOGIN] 에러 응답:', error?.response);
      console.error('❌ [DEV LOGIN] 에러 상태:', error?.response?.status);
      console.error('❌ [DEV LOGIN] 에러 데이터:', error?.response?.data);

      Alert.alert(
        '로그인 실패',
        error?.response?.data?.message ||
          '사용자를 찾을 수 없습니다. 올바른 ID를 입력해주세요.'
      );
    } finally {
      console.log('🏁 [DEV LOGIN] 로딩 상태 종료');
      setIsLoading(false);
    }
  };

  const handleKakaoLogin = () => {
    console.log('🍕 [KAKAO LOGIN] 카카오 로그인 시작');
    console.log(
      '🌐 [KAKAO LOGIN] WebView URL:',
      `${config.apiBaseUrl}/oauth2/authorization/kakao`
    );
    console.log('🔧 [KAKAO LOGIN] config.apiBaseUrl:', config.apiBaseUrl);
    setShowWebView(true);
    console.log('📱 [KAKAO LOGIN] WebView 모달 열기');
  };

  const handleWebViewNavigationStateChange = async (navState: any) => {
    const { url } = navState;
    console.log('🌐 [WEBVIEW] URL 변경:', url);
    console.log('🔍 [WEBVIEW] URL 분석 시작');

    // 로그인 성공 후 리디렉션 URL 체크
    if (
      url.includes('localhost:3000') ||
      url.includes('j13b208.p.ssafy.io:3000')
    ) {
      console.log('✅ [WEBVIEW] 로그인 성공 URL 감지:', url);

      // URL에서 직접 토큰 추출 시도
      try {
        console.log('🔍 [WEBVIEW] URL 파싱 시작');
        const urlObj = new URL(url);
        const accessToken = urlObj.searchParams.get('access_token');
        const refreshToken = urlObj.searchParams.get('refresh_token');

        console.log(
          '🔑 [WEBVIEW] 추출된 accessToken:',
          accessToken ? `${accessToken.substring(0, 20)}...` : '없음'
        );
        console.log(
          '🔑 [WEBVIEW] 추출된 refreshToken:',
          refreshToken ? `${refreshToken.substring(0, 20)}...` : '없음'
        );

        if (accessToken && refreshToken) {
          console.log('✅ [WEBVIEW] URL에서 로그인 토큰 추출 성공');
          console.log('💾 [WEBVIEW] 토큰 저장 시작');
          login(accessToken, refreshToken);
          console.log('✅ [WEBVIEW] 토큰 저장 완료');
          setShowWebView(false);
          console.log('🏠 [WEBVIEW] 메인 화면으로 이동');
          router.replace('/(tabs)');
          return;
        }
      } catch (error) {
        console.error('❌ [WEBVIEW] URL 파싱 실패:', error);
      }

      // URL에 토큰이 없으면 회원가입으로 간주
      console.log('📝 [WEBVIEW] 토큰이 없어 회원가입으로 이동');
      setShowWebView(false);
      router.push('/signup');
    }

    // 회원가입 페이지로 리디렉션된 경우
    if (url.includes('/signup')) {
      console.log('📝 [WEBVIEW] 회원가입 페이지로 이동... URL:', url);
      setShowWebView(false);

      // URL에서 temp_token 추출 시도
      try {
        console.log('🔍 [WEBVIEW] temp_token 추출 시도');
        const urlObj = new URL(url);
        const tempToken = urlObj.searchParams.get('temp_token');
        if (tempToken) {
          console.log(
            '📝 [WEBVIEW] URL에서 temp_token 추출:',
            tempToken.substring(0, 20) + '...'
          );
          await AsyncStorage.setItem('temp_token', tempToken);
          console.log('💾 [WEBVIEW] temp_token 저장 완료');
        } else {
          console.log('❌ [WEBVIEW] temp_token이 URL에 없음');
        }
      } catch (error) {
        console.error('❌ [WEBVIEW] URL 파싱 실패:', error);
      }

      router.push('/signup');
    }

    // 에러 처리
    if (url.includes('error')) {
      console.error('❌ [WEBVIEW] OAuth 로그인 에러 감지');
      setShowWebView(false);
    }

    // 딥링크 처리
    if (url.includes('daeyeohaeyoung://')) {
      console.log('🔗 [WEBVIEW] 딥링크 감지:', url);

      if (url.includes('daeyeohaeyoung://login/success')) {
        console.log('✅ [WEBVIEW] 로그인 성공 딥링크 감지');
        // 로그인 성공 - 토큰 추출
        try {
          const urlObj = new URL(url);
          const accessToken = urlObj.searchParams.get('access_token');
          const refreshToken = urlObj.searchParams.get('refresh_token');

          console.log(
            '🔑 [WEBVIEW] 추출된 accessToken:',
            accessToken ? `${accessToken.substring(0, 20)}...` : '없음'
          );
          console.log(
            '🔑 [WEBVIEW] 추출된 refreshToken:',
            refreshToken ? `${refreshToken.substring(0, 20)}...` : '없음'
          );

          if (accessToken && refreshToken) {
            console.log('✅ [WEBVIEW] URL에서 로그인 토큰 추출 성공');
            console.log('💾 [WEBVIEW] 토큰 저장 시작');
            login(accessToken, refreshToken);
            console.log('✅ [WEBVIEW] 토큰 저장 완료');
            setShowWebView(false);
            console.log('🏠 [WEBVIEW] 메인 화면으로 이동');
            router.replace('/(tabs)');
            return;
          } else {
            console.log('❌ [WEBVIEW] 토큰이 없음');
          }
        } catch (error) {
          console.error('❌ [WEBVIEW] URL 파싱 실패:', error);
        }
        setShowWebView(false);
      } else if (url.includes('daeyeohaeyoung://login/signup')) {
        console.log('📝 [WEBVIEW] 회원가입 필요 딥링크 감지');
        // 회원가입 필요 - temp_token 추출
        try {
          const urlObj = new URL(url);
          const tempToken = urlObj.searchParams.get('temp_token');

          if (tempToken) {
            console.log(
              '📝 [WEBVIEW] URL에서 temp_token 추출:',
              tempToken.substring(0, 20) + '...'
            );
            await AsyncStorage.setItem('temp_token', tempToken);
            console.log('💾 [WEBVIEW] temp_token 저장 완료');
          } else {
            console.log('❌ [WEBVIEW] temp_token이 URL에 없음');
          }
        } catch (error) {
          console.error('❌ [WEBVIEW] URL 파싱 실패:', error);
        }

        setShowWebView(false);
        console.log('📝 [WEBVIEW] 회원가입 화면으로 이동');
        router.push('/signup');
      } else {
        console.log('❓ [WEBVIEW] 알 수 없는 딥링크:', url);
        setShowWebView(false);
      }
    }

    // URL에서 토큰이 직접 포함된 경우 처리 (백업 방법)
    if (url.includes('access_token=') && url.includes('refresh_token=')) {
      console.log('🔍 [WEBVIEW] URL에서 직접 토큰 감지');
      try {
        const urlObj = new URL(url);
        const accessToken = urlObj.searchParams.get('access_token');
        const refreshToken = urlObj.searchParams.get('refresh_token');

        if (accessToken && refreshToken) {
          console.log('✅ [WEBVIEW] 직접 토큰 추출 성공');
          login(accessToken, refreshToken);
          setShowWebView(false);
          router.replace('/(tabs)');
          return;
        }
      } catch (error) {
        console.error('❌ [WEBVIEW] 직접 토큰 추출 실패:', error);
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header title="대여해영" />
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollContainer}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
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

              {/* 개발자 로그인 섹션 */}
              <View style={styles.devLoginSection}>
                <Text
                  variant="body"
                  weight="medium"
                  style={styles.devLoginTitle}
                >
                  🔧 개발자 로그인
                </Text>

                <View style={styles.userIdInput}>
                  <Input
                    placeholder="사용자 ID를 입력하세요"
                    value={userId}
                    onChangeText={setUserId}
                    keyboardType="numeric"
                    editable={!isLoading}
                    onFocus={() => {
                      console.log('🔍 [INPUT] 포커스됨 - 스크롤 시작');
                      setTimeout(() => {
                        scrollViewRef.current?.scrollToEnd({ animated: true });
                      }, 100);
                    }}
                    onBlur={() => {
                      console.log('🔍 [INPUT] 포커스 해제됨');
                    }}
                  />
                </View>

                <Button
                  title={isLoading ? '로그인 중...' : '로그인'}
                  onPress={handleDevLogin}
                  variant="primary"
                  size="large"
                  fullWidth
                  disabled={isLoading}
                  style={styles.devButton}
                />

                {isLoading && (
                  <ActivityIndicator
                    size="small"
                    color={Colors.primary}
                    style={styles.loadingIndicator}
                  />
                )}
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
        </ScrollView>
      </KeyboardAvoidingView>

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
              console.log('📨 [WEBVIEW] 메시지 수신:', event.nativeEvent.data);
              try {
                const data = JSON.parse(event.nativeEvent.data);
                if (data.type === 'login_success') {
                  console.log('✅ [WEBVIEW] 로그인 성공 메시지 수신');
                  login(data.accessToken, data.refreshToken);
                  setShowWebView(false);
                  router.replace('/(tabs)');
                }
              } catch (error) {
                console.log(
                  '📨 [WEBVIEW] 일반 메시지:',
                  event.nativeEvent.data
                );
              }
            }}
            injectedJavaScript={`
              // 페이지 로드 확인 및 딥링크 감지
              console.log('WebView 페이지 로드됨:', window.location.href);
              
              // 딥링크 감지 함수
              function checkForDeepLink() {
                const currentUrl = window.location.href;
                console.log('현재 URL 체크:', currentUrl);
                
                // daeyeohaeyoung:// 딥링크 감지
                if (currentUrl.includes('daeyeohaeyoung://')) {
                  console.log('딥링크 감지됨:', currentUrl);
                  
                  // React Native로 메시지 전송
                  if (window.ReactNativeWebView) {
                    try {
                      const urlObj = new URL(currentUrl);
                      const accessToken = urlObj.searchParams.get('access_token');
                      const refreshToken = urlObj.searchParams.get('refresh_token');
                      
                      if (accessToken && refreshToken) {
                        console.log('토큰 발견, 메시지 전송');
                        window.ReactNativeWebView.postMessage(JSON.stringify({
                          type: 'login_success',
                          accessToken: accessToken,
                          refreshToken: refreshToken
                        }));
                      }
                    } catch (error) {
                      console.error('URL 파싱 에러:', error);
                    }
                  }
                }
                
                // URL에 토큰이 직접 포함된 경우도 체크
                if (currentUrl.includes('access_token=') && currentUrl.includes('refresh_token=')) {
                  console.log('URL에서 직접 토큰 감지');
                  
                  if (window.ReactNativeWebView) {
                    try {
                      const urlObj = new URL(currentUrl);
                      const accessToken = urlObj.searchParams.get('access_token');
                      const refreshToken = urlObj.searchParams.get('refresh_token');
                      
                      if (accessToken && refreshToken) {
                        console.log('직접 토큰 발견, 메시지 전송');
                        window.ReactNativeWebView.postMessage(JSON.stringify({
                          type: 'login_success',
                          accessToken: accessToken,
                          refreshToken: refreshToken
                        }));
                      }
                    } catch (error) {
                      console.error('직접 토큰 파싱 에러:', error);
                    }
                  }
                }
              }
              
              // 페이지 로드 시 딥링크 체크
              checkForDeepLink();
              
              // URL 변경 감지를 위한 인터벌 (더 자주 체크)
              setInterval(checkForDeepLink, 500);
              
              true;
            `}
            startInLoadingState={true}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            onLoadStart={() => {
              console.log('🚀 [WEBVIEW] 페이지 로드 시작');
            }}
            onLoadEnd={() => {
              console.log('✅ [WEBVIEW] 페이지 로드 완료');
            }}
            onError={(error) => {
              console.error('❌ [WEBVIEW] 에러:', error);
            }}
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
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 32,
    paddingBottom: 20,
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
    flex: 1,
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
  devLoginSection: {
    width: '100%',
    marginTop: 20,
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  devLoginTitle: {
    marginBottom: 12,
    textAlign: 'center',
    color: '#6c757d',
  },
  userIdInput: {
    marginBottom: 12,
  },
  devButton: {
    marginTop: 8,
  },
  loadingIndicator: {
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
