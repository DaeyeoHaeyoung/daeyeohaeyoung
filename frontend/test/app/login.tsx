import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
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
import Constants from 'expo-constants';
import Colors from '@/constants/Theme';
import Logo from '@/components/Logo';
import Button from '@/components/Button';
import AppText from '@/components/AppText';
import Input from '@/components/Input';
import { useAuth } from '@/stores/authStore';
import { useUser } from '@/stores/userStore';
import config from '@/config/environment';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { postRequest, getRequest } from '@/api/requests';
import { getCurrentUser } from '@/api/user';

const Text = AppText;

export default function LoginScreen() {
  const router = useRouter();
  const { login, isAuthenticated, accessToken } = useAuth();
  const { updateUser, setUser } = useUser();
  const [showWebView, setShowWebView] = useState(false);
  const [userId, setUserId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  // 로그인 상태 확인
  useEffect(() => {
    if (isAuthenticated && accessToken) {
      console.log('✅ [LOGIN] 이미 로그인됨 - 메인 화면으로 리다이렉트');
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, accessToken, router]);

  // Expo 환경 감지 함수
  const isExpoGo = () => {
    console.log('🔍 [ENV] Platform.OS:', Platform.OS);
    console.log('🔍 [ENV] Constants.appOwnership:', Constants.appOwnership);
    console.log(
      '🔍 [ENV] Constants.executionEnvironment:',
      Constants.executionEnvironment
    );

    // Android에서는 항상 false 반환 (네이티브 빌드로 간주)
    if (Platform.OS === 'android') {
      console.log('📱 [ENV] Android 감지 - 네이티브 빌드로 간주');
      return false;
    }

    // iOS에서만 Expo Go 환경 체크
    const isExpo =
      Constants.appOwnership === 'expo' ||
      Constants.executionEnvironment === 'storeClient';
    console.log('📱 [ENV] iOS Expo Go 여부:', isExpo);

    if (isExpo) {
      console.log('📱 [ENV] iOS Expo Go 환경 - 외부로 열기');
    } else {
      console.log('📱 [ENV] iOS 네이티브 빌드 - 토큰 직접 추출');
    }

    return isExpo;
  };

  // daeyeohaeyoung:// → exp:// 변환 함수
  const convertToExpoDeepLink = (originalUrl: string) => {
    try {
      const urlObj = new URL(originalUrl);
      const path = urlObj.pathname; // /login/success 또는 /login/signup
      const queryParams: { [key: string]: string } = {};

      // 쿼리 파라미터 추출
      urlObj.searchParams.forEach((value, key) => {
        queryParams[key] = value;
      });

      // exp:// 딥링크 생성
      const expoUrl = Linking.createURL(path, { queryParams });
      console.log('🔄 [DEEPLINK] 변환:', originalUrl, '→', expoUrl);
      return expoUrl;
    } catch (error) {
      console.error('❌ [DEEPLINK] URL 변환 실패:', error);
      return originalUrl;
    }
  };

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

  // 개발자 로그인 - 운영 환경에서는 주석 처리
  /*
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

      // 실제 API 호출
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

      // 실제 토큰 사용
      const accessToken = response.data.accessToken;
      const refreshToken = response.data.refreshToken;

      console.log('🔧 [DEV LOGIN] 실제 토큰 사용:', {
        accessToken: accessToken.substring(0, 20) + '...',
        refreshToken: refreshToken.substring(0, 20) + '...',
      });

      // 토큰 저장
      console.log('💾 [DEV LOGIN] 토큰 저장 시작');
      login(accessToken, refreshToken);
      console.log('✅ [DEV LOGIN] 토큰 저장 완료');

      // 유저 정보 조회 및 저장
      try {
        console.log('🔍 [DEV LOGIN] 유저 정보 조회 시작');
        const userResponse = await getCurrentUser();
        console.log('📝 [DEV LOGIN] 서버 응답 전체:', userResponse);

        // 서버 응답에서 사용자 데이터 추출
        const userData = userResponse.data || userResponse;
        console.log('👤 [DEV LOGIN] 사용자 데이터:', userData);

        // userStore에 사용자 정보 저장
        setUser({
          id: userData.id,
          name: userData.name || userData.nickname || `개발자${userIdNumber}`,
          email: userData.email || `dev${userIdNumber}@example.com`,
          profileImage: userData.profileImage || userData.profile_image || '',
          role: userData.role || 'USER',
          location: userData.location || '위치 미설정',
          joinDate: userData.joinDate || new Date().toISOString().slice(0, 7),
          rating: userData.rating || 5.0,
          reviewCount: userData.reviewCount || 0,
          accountNumber: userData.accountNumber || '계좌 미등록',
        });

        console.log('✅ [DEV LOGIN] 유저 정보 저장 완료');

        // accessToken 전체 출력
        console.log('🔑 [DEV LOGIN] accessToken 전체:', accessToken);
      } catch (userError) {
        console.warn('⚠️ [DEV LOGIN] 유저 정보 조회 실패:', userError);

        // 실패 시 기본 사용자 정보 설정 (updateUser 방식으로 fallback)
        const fallbackUserData = {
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
        };

        // setUser와 updateUser 둘 다 시도
        setUser(fallbackUserData);
        updateUser(fallbackUserData);

        console.log('✅ [DEV LOGIN] 기본 사용자 정보 설정 완료');
      }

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
  */

  // 카카오 인증 코드 처리 함수
  const handleKakaoAuthCode = async (code: string) => {
    try {
      console.log('🔍 [KAKAO AUTH] 인증 코드로 토큰 요청 시작');
      console.log('🔑 [KAKAO AUTH] 인증 코드:', code.substring(0, 20) + '...');

      // 백엔드 OAuth 엔드포인트로 토큰 요청 (POST 방식)
      const response = await postRequest<{
        code: string;
        data: {
          accessToken: string;
          refreshToken: string;
        };
        message: string;
      }>(`/v1/auth/login/oauth2/code/kakao`, {
        code: code,
      });

      console.log('✅ [KAKAO AUTH] 백엔드 응답 성공:', response);
      console.log('🔍 [KAKAO AUTH] response.data:', response.data);
      console.log(
        '🔍 [KAKAO AUTH] response.data.accessToken:',
        response.data.accessToken
      );
      console.log(
        '🔍 [KAKAO AUTH] response.data.refreshToken:',
        response.data.refreshToken
      );

      const accessToken = response.data.accessToken;
      const refreshToken = response.data.refreshToken;

      console.log(
        '🔑 [KAKAO AUTH] 원본 accessToken 길이:',
        accessToken?.length
      );
      console.log(
        '🔑 [KAKAO AUTH] 원본 accessToken 전체:',
        JSON.stringify(accessToken)
      );
      console.log('🔑 [KAKAO AUTH] refreshToken 길이:', refreshToken?.length);
      console.log('🔑 [KAKAO AUTH] refreshToken:', refreshToken);

      // 토큰 저장 전에 한 번 더 확인
      console.log('🔍 [KAKAO AUTH] 저장 전 accessToken 재확인:', accessToken);
      console.log(
        '🔍 [KAKAO AUTH] 저장 전 accessToken 타입:',
        typeof accessToken
      );

      // 토큰 저장
      login(accessToken, refreshToken);

      console.log('✅ [KAKAO AUTH] 로그인 완료 - 메인 화면으로 이동');
      setShowWebView(false);

      // 유저 정보 조회 및 저장
      try {
        console.log('🔍 [KAKAO AUTH] 유저 정보 조회 시도');
        const userResponse = await getCurrentUser();
        console.log('📝 [KAKAO AUTH] 서버 응답 전체:', userResponse);

        // 서버 응답에서 사용자 데이터 추출
        const userData = userResponse.data || userResponse;
        console.log('👤 [KAKAO AUTH] 사용자 데이터:', userData);

        // userStore에 사용자 정보 저장
        setUser({
          id: userData.id,
          name: userData.name || userData.nickname || '사용자',
          email: userData.email,
          profileImage: userData.profileImage || userData.profile_image || '',
          role: userData.role || 'USER',
          location: userData.location || '위치 미설정',
          joinDate: userData.joinDate || new Date().toISOString().slice(0, 7),
          rating: userData.rating || 5.0,
          reviewCount: userData.reviewCount || 0,
          accountNumber: userData.accountNumber || '계좌 미등록',
        });

        console.log('✅ [KAKAO AUTH] 유저 정보 저장 완료');
      } catch (error) {
        console.warn(
          '⚠️ [KAKAO AUTH] 유저 정보 조회 실패 (무시하고 진행):',
          error
        );

        // 실패 시 기본 사용자 정보 설정
        setUser({
          id: Date.now(), // 임시 ID
          name: '사용자',
          email: 'unknown@example.com',
          profileImage: '',
          role: 'USER',
          location: '위치 미설정',
          joinDate: new Date().toISOString().slice(0, 7),
          rating: 5.0,
          reviewCount: 0,
          accountNumber: '계좌 미등록',
        });

        console.log('✅ [KAKAO AUTH] 기본 사용자 정보 설정 완료');
      }

      router.replace('/(tabs)');
    } catch (error) {
      console.error('❌ [KAKAO AUTH] 로그인 실패:', error);
      Alert.alert('로그인 실패', '카카오 로그인 처리 중 오류가 발생했습니다.');
      setShowWebView(false);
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

  // 카카오톡 로그인 성공 후 유저 정보 조회
  const handleKakaoLoginSuccess = async (
    accessToken: string,
    refreshToken: string
  ) => {
    try {
      console.log('🔍 [KAKAO LOGIN] 유저 정보 조회 시작');

      // 먼저 토큰을 저장
      login(accessToken, refreshToken);

      // 유저 정보 조회
      const userResponse = await getCurrentUser();
      console.log(
        '✅ [KAKAO LOGIN] 유저 정보 조회 성공:',
        JSON.stringify(userResponse, null, 2)
      );

      // 서버 응답에서 사용자 데이터 추출
      const userData = userResponse.data || userResponse;
      console.log('👤 [KAKAO LOGIN] 추출된 사용자 데이터:', userData);

      // 유저 정보를 스토어에 저장 (올바른 구조로)
      setUser({
        id: userData.id,
        name: userData.name || userData.nickname || '사용자',
        email: userData.email,
        profileImage: userData.profileImage || userData.profile_image || '',
        role: userData.role || 'USER',
        location: userData.location || '위치 미설정',
        joinDate: userData.joinDate || new Date().toISOString().slice(0, 7),
        rating: userData.rating || 5.0,
        reviewCount: userData.reviewCount || 0,
        accountNumber: userData.accountNumber || '계좌 미등록',
      });

      // accessToken 전체 출력
      console.log('🔑 [KAKAO LOGIN] accessToken 전체:', accessToken);

      console.log('✅ [KAKAO LOGIN] 로그인 완료 - 메인 화면으로 이동');
      router.replace('/(tabs)');
    } catch (error) {
      console.error('❌ [KAKAO LOGIN] 유저 정보 조회 실패:', error);

      // 유저 정보 조회 실패해도 토큰은 저장하고 진행
      console.log('⚠️ [KAKAO LOGIN] 기본 사용자 정보로 진행');
      setUser({
        id: 1,
        name: '카카오 사용자',
        email: 'kakao@example.com',
        profileImage:
          'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=200',
        role: 'USER',
        location: '대전시 유성구',
        joinDate: '2024.01',
        rating: 5.0,
        reviewCount: 0,
        accountNumber: '0000-00-000000 (카카오뱅크)',
      });

      router.replace('/(tabs)');
    }
  };

  // 자동로그인 해제 함수
  const handleClearAutoLogin = async () => {
    Alert.alert(
      '자동로그인 해제',
      '저장된 로그인 정보를 모두 삭제하시겠습니까?\n\n다음에 앱을 실행할 때 다시 로그인해야 합니다.',
      [
        {
          text: '취소',
          style: 'cancel',
        },
        {
          text: '해제',
          style: 'destructive',
          onPress: async () => {
            try {
              console.log('🧹 [CLEAR AUTO LOGIN] 자동로그인 해제 시작');

              // AsyncStorage에서 인증 관련 데이터 삭제
              await AsyncStorage.multiRemove([
                'auth-store',
                'user-store',
                'temp_token',
              ]);

              console.log('✅ [CLEAR AUTO LOGIN] AsyncStorage 초기화 완료');

              Alert.alert(
                '완료',
                '자동로그인이 해제되었습니다.\n앱을 다시 시작하면 로그인 화면이 나타납니다.',
                [
                  {
                    text: '확인',
                    onPress: () => {
                      // 앱 종료 (실제로는 앱이 백그라운드로 갔다가 다시 포그라운드로 올 때 초기화됨)
                      console.log('🔄 [CLEAR AUTO LOGIN] 앱 재시작 필요');
                    },
                  },
                ]
              );
            } catch (error) {
              console.error(
                '❌ [CLEAR AUTO LOGIN] 자동로그인 해제 실패:',
                error
              );
              Alert.alert(
                '오류',
                '자동로그인 해제 중 오류가 발생했습니다.\n앱을 완전히 종료 후 다시 시작해주세요.'
              );
            }
          },
        },
      ]
    );
  };

  const handleWebViewNavigationStateChange = async (navState: any) => {
    const { url } = navState;
    console.log('🌐 [WEBVIEW] URL 변경:', url);
    console.log('🔍 [WEBVIEW] URL 분석 시작');
    console.log('🔍 [WEBVIEW] URL 타입:', typeof url);
    console.log('🔍 [WEBVIEW] URL 길이:', url?.length);
    console.log(
      '🔍 [WEBVIEW] daeyeohaeyoung 포함 여부:',
      url?.includes('daeyeohaeyoung')
    );
    console.log('🔍 [WEBVIEW] login 포함 여부:', url?.includes('login'));

    // daeyeohaeyoung://login/ 스킴 리다이렉트 처리
    if (url.includes('daeyeohaeyoung://login/')) {
      console.log(
        '✅ [WEBVIEW] daeyeohaeyoung://login/ 스킴 리다이렉트 감지:',
        url
      );

      try {
        const urlObj = new URL(url);
        const accessToken = urlObj.searchParams.get('access_token');
        const refreshToken = urlObj.searchParams.get('refresh_token');
        const tempToken = urlObj.searchParams.get('temp_token');

        console.log(
          '🔑 [WEBVIEW] 추출된 accessToken:',
          accessToken ? `${accessToken.substring(0, 20)}...` : '없음'
        );
        console.log(
          '🔑 [WEBVIEW] 추출된 refreshToken:',
          refreshToken ? `${refreshToken.substring(0, 20)}...` : '없음'
        );
        console.log(
          '🔑 [WEBVIEW] 추출된 tempToken:',
          tempToken ? `${tempToken.substring(0, 20)}...` : '없음'
        );

        if (accessToken && refreshToken) {
          console.log('✅ [WEBVIEW] 로그인 성공 - 토큰 추출 완료');
          setShowWebView(false);
          handleKakaoLoginSuccess(accessToken, refreshToken);
          return;
        } else if (tempToken) {
          console.log('📝 [WEBVIEW] 회원가입 필요 - temp_token 추출 완료');
          await AsyncStorage.setItem('temp_token', tempToken);
          setShowWebView(false);
          router.push('/signup');
          return;
        }
      } catch (error) {
        console.error('❌ [WEBVIEW] 스킴 URL 파싱 실패:', error);
      }
    }

    // Spring Security OAuth2 리다이렉트 처리 (백업)
    if (
      url.includes('/success?access_token=') &&
      url.includes('refresh_token=')
    ) {
      console.log('✅ [WEBVIEW] OAuth 로그인 성공 리다이렉트 감지:', url);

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
          console.log('✅ [WEBVIEW] 토큰 추출 성공 - 로그인 처리');
          setShowWebView(false);
          handleKakaoLoginSuccess(accessToken, refreshToken);
          return;
        }
      } catch (error) {
        console.error('❌ [WEBVIEW] 토큰 추출 실패:', error);
      }
    }

    // 회원가입 필요 리다이렉트 처리
    if (url.includes('/login/signup?temp_token=')) {
      console.log('📝 [WEBVIEW] 회원가입 필요 리다이렉트 감지:', url);

      try {
        const urlObj = new URL(url);
        const tempToken = urlObj.searchParams.get('temp_token');

        if (tempToken) {
          console.log(
            '📝 [WEBVIEW] temp_token 추출:',
            tempToken.substring(0, 20) + '...'
          );
          await AsyncStorage.setItem('temp_token', tempToken);
          setShowWebView(false);
          router.push('/signup');
          return;
        }
      } catch (error) {
        console.error('❌ [WEBVIEW] temp_token 추출 실패:', error);
      }
    }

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
          setShowWebView(false);
          console.log('🔍 [WEBVIEW] 유저 정보 조회 시작');
          handleKakaoLoginSuccess(accessToken, refreshToken);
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

    // daeyeohaeyoung:// URL 감지 시 처리
    if (url.includes('daeyeohaeyoung://')) {
      console.log('🔗 [WEBVIEW] daeyeohaeyoung:// URL 감지:', url);
      console.log('🔍 [WEBVIEW] URL 길이:', url.length);
      console.log('🔍 [WEBVIEW] URL 시작 부분:', url.substring(0, 50));

      // URL에서 토큰 추출
      try {
        const urlObj = new URL(url);
        const accessToken = urlObj.searchParams.get('access_token');
        const refreshToken = urlObj.searchParams.get('refresh_token');

        if (accessToken && refreshToken) {
          console.log('✅ [WEBVIEW] URL에서 로그인 토큰 추출 성공');
          console.log('💾 [WEBVIEW] 토큰 저장 시작');
          login(accessToken, refreshToken);
          console.log('✅ [WEBVIEW] 토큰 저장 완료');
          setShowWebView(false);
          console.log('🔍 [WEBVIEW] 유저 정보 조회 시작');
          handleKakaoLoginSuccess(accessToken, refreshToken);
          return;
        } else {
          console.log('❌ [WEBVIEW] URL에 토큰이 없음');
        }
      } catch (error) {
        console.error('❌ [WEBVIEW] URL 파싱 실패:', error);
      }

      // 토큰이 없으면 외부로 열기
      try {
        await Linking.openURL(url);
        console.log('✅ [WEBVIEW] daeyeohaeyoung:// URL 외부 열기 성공');
        setShowWebView(false);
        return;
      } catch (error) {
        console.error(
          '❌ [WEBVIEW] daeyeohaeyoung:// URL 외부 열기 실패:',
          error
        );
      }
    }

    // exp:// URL 감지 시 환경별 처리 (기존 코드 유지)
    if (url.includes('exp://ydxal_u-anonymous-8081.exp.direct')) {
      console.log('🔗 [WEBVIEW] exp:// URL 감지:', url);
      console.log('🔍 [WEBVIEW] URL 길이:', url.length);
      console.log('🔍 [WEBVIEW] URL 시작 부분:', url.substring(0, 50));

      // 환경 감지 강제 호출
      const isExpoEnvironment = isExpoGo();
      console.log('🔍 [WEBVIEW] isExpoGo() 결과:', isExpoEnvironment);

      // Expo Go 환경에서는 외부로 열기
      if (isExpoEnvironment) {
        console.log('📱 [WEBVIEW] Expo Go 환경 - 외부로 열기');
        try {
          await Linking.openURL(url);
          console.log('✅ [WEBVIEW] exp:// URL 외부 열기 성공');
          setShowWebView(false);
          return;
        } catch (error) {
          console.error('❌ [WEBVIEW] exp:// URL 외부 열기 실패:', error);
        }
      } else {
        // Android 네이티브 빌드에서는 토큰 직접 추출
        console.log('📱 [WEBVIEW] Android 네이티브 빌드 - 토큰 직접 추출');
        try {
          const urlObj = new URL(url);
          const accessToken = urlObj.searchParams.get('access_token');
          const refreshToken = urlObj.searchParams.get('refresh_token');

          if (accessToken && refreshToken) {
            console.log('✅ [WEBVIEW] exp:// URL에서 토큰 추출 성공');
            console.log('🔑 [WEBVIEW] accessToken 길이:', accessToken.length);
            console.log('🔑 [WEBVIEW] refreshToken 길이:', refreshToken.length);

            console.log('💾 [WEBVIEW] login() 함수 호출 시작');
            login(accessToken, refreshToken);
            console.log('✅ [WEBVIEW] login() 함수 호출 완료');

            console.log('🏠 [WEBVIEW] 메인 화면으로 이동 시작');
            console.log('🔍 [WEBVIEW] 현재 라우터 상태:', router);

            // WebView를 먼저 닫고, 외부에서 라우팅 처리
            console.log('🚪 [WEBVIEW] WebView 닫기 후 외부에서 라우팅 처리');
            setShowWebView(false);

            // 외부에서 라우팅 처리
            setTimeout(() => {
              console.log('⏰ [EXTERNAL] 외부에서 라우팅 시도');
              try {
                router.push('/(tabs)');
                console.log('✅ [EXTERNAL] 외부에서 라우팅 완료');
              } catch (error) {
                console.error('❌ [EXTERNAL] 외부에서 라우팅 실패:', error);
              }
            }, 1000);

            console.log('✅ [WEBVIEW] 메인 화면으로 이동 완료');
            return;
          }
        } catch (error) {
          console.error('❌ [WEBVIEW] exp:// URL 토큰 추출 실패:', error);
        }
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
    <View style={styles.container}>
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

              {/* 개발자 로그인 섹션 - 운영 환경에서는 주석 처리 */}
              {/*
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
              </View>
              */}

              {isLoading && (
                <ActivityIndicator
                  size="small"
                  color={Colors.primary}
                  style={styles.loadingIndicator}
                />
              )}
            </View>
          </View>

          {/* 자동로그인 해제 버튼 - 주석처리 */}
          {/* <View style={styles.autoLoginSection}>
            <TouchableOpacity
              onPress={handleClearAutoLogin}
              style={styles.clearAutoLoginButton}
              activeOpacity={0.7}
            >
              <Text
                variant="caption"
                color="secondary"
                align="center"
                style={styles.clearAutoLoginText}
              >
                🔄 자동로그인 해제
              </Text>
            </TouchableOpacity>
          </View> */}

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
        <View style={{ flex: 1 }}>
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
            onShouldStartLoadWithRequest={(request) => {
              console.log(
                '🔍 [WEBVIEW] onShouldStartLoadWithRequest:',
                request.url
              );
              console.log(
                '🔍 [WEBVIEW] onShouldStartLoadWithRequest - daeyeohaeyoung 포함:',
                request.url?.includes('daeyeohaeyoung')
              );
              console.log(
                '🔍 [WEBVIEW] onShouldStartLoadWithRequest - login 포함:',
                request.url?.includes('login')
              );

              // daeyeohaeyoung:// 딥링크 감지
              if (request.url.includes('daeyeohaeyoung://')) {
                console.log(
                  '🔗 [WEBVIEW] 딥링크 감지 (onShouldStartLoadWithRequest):',
                  request.url
                );
                console.log('🔍 [WEBVIEW] Expo 환경 여부:', isExpoGo());

                // Expo Go 환경에서는 exp://로 변환하여 처리
                if (isExpoGo()) {
                  console.log('📱 [WEBVIEW] Expo Go 환경 - exp://로 변환');
                  const expoUrl = convertToExpoDeepLink(request.url);
                  console.log('🔄 [WEBVIEW] 변환된 URL:', expoUrl);

                  // 변환된 URL로 딥링크 열기
                  Linking.openURL(expoUrl)
                    .then(() => {
                      console.log('✅ [WEBVIEW] exp:// 딥링크 열기 성공');
                    })
                    .catch((error) => {
                      console.error(
                        '❌ [WEBVIEW] exp:// 딥링크 열기 실패:',
                        error
                      );
                    });
                  setShowWebView(false);
                  return false; // WebView에서 로드하지 않음
                }

                // 네이티브 빌드에서는 기존 로직 그대로 처리
                console.log('📱 [WEBVIEW] 네이티브 빌드 - 직접 처리');
                if (request.url.includes('daeyeohaeyoung://login/success')) {
                  console.log('✅ [WEBVIEW] 로그인 성공 딥링크 감지');
                  // 로그인 성공 - 토큰 추출
                  try {
                    const urlObj = new URL(request.url);
                    const accessToken = urlObj.searchParams.get('access_token');
                    const refreshToken =
                      urlObj.searchParams.get('refresh_token');

                    if (accessToken && refreshToken) {
                      console.log('✅ [WEBVIEW] URL에서 로그인 토큰 추출 성공');
                      login(accessToken, refreshToken);
                      setShowWebView(false);
                      router.replace('/(tabs)');
                      return false;
                    }
                  } catch (error) {
                    console.error('❌ [WEBVIEW] URL 파싱 실패:', error);
                  }
                  setShowWebView(false);
                } else if (
                  request.url.includes('daeyeohaeyoung://login/signup')
                ) {
                  console.log('📝 [WEBVIEW] 회원가입 필요 딥링크 감지');
                  // 회원가입 필요 - temp_token 추출
                  try {
                    const urlObj = new URL(request.url);
                    const tempToken = urlObj.searchParams.get('temp_token');

                    if (tempToken) {
                      console.log(
                        '📝 [WEBVIEW] URL에서 temp_token 추출:',
                        tempToken.substring(0, 20) + '...'
                      );
                      AsyncStorage.setItem('temp_token', tempToken).then(() => {
                        console.log('💾 [WEBVIEW] temp_token 저장 완료');
                      });
                    }
                  } catch (error) {
                    console.error('❌ [WEBVIEW] URL 파싱 실패:', error);
                  }

                  setShowWebView(false);
                  router.push('/signup');
                } else {
                  console.log('❓ [WEBVIEW] 알 수 없는 딥링크:', request.url);
                  setShowWebView(false);
                }
                return false; // WebView에서 로드하지 않음
              }

              // 다른 URL들은 정상적으로 로드
              return true;
            }}
            onMessage={async (event) => {
              console.log('📨 [WEBVIEW] 메시지 수신:', event.nativeEvent.data);
              try {
                const data = JSON.parse(event.nativeEvent.data);

                if (data.type === 'deep_link_detected') {
                  console.log(
                    '🔗 [WEBVIEW] 딥링크 감지 메시지 수신:',
                    data.url
                  );
                  console.log('🔍 [WEBVIEW] Expo 환경 여부:', isExpoGo());

                  // Expo Go 환경에서는 exp://로 변환하여 처리
                  if (isExpoGo()) {
                    console.log('📱 [WEBVIEW] Expo Go 환경 - exp://로 변환');
                    const expoUrl = convertToExpoDeepLink(data.url);
                    console.log('🔄 [WEBVIEW] 변환된 URL:', expoUrl);

                    // 변환된 URL로 딥링크 열기
                    try {
                      await Linking.openURL(expoUrl);
                      console.log('✅ [WEBVIEW] exp:// 딥링크 열기 성공');
                    } catch (error) {
                      console.error(
                        '❌ [WEBVIEW] exp:// 딥링크 열기 실패:',
                        error
                      );
                    }
                    setShowWebView(false);
                    return;
                  }

                  // 네이티브 빌드에서는 기존 로직으로 처리
                  console.log('📱 [WEBVIEW] 네이티브 빌드 - 직접 처리');
                  if (data.url.includes('daeyeohaeyoung://login/success')) {
                    console.log('✅ [WEBVIEW] 로그인 성공 딥링크 처리');
                    try {
                      const urlObj = new URL(data.url);
                      const accessToken =
                        urlObj.searchParams.get('access_token');
                      const refreshToken =
                        urlObj.searchParams.get('refresh_token');

                      if (accessToken && refreshToken) {
                        console.log('✅ [WEBVIEW] 토큰 추출 성공');
                        login(accessToken, refreshToken);
                        setShowWebView(false);
                        router.replace('/(tabs)');
                        return;
                      }
                    } catch (error) {
                      console.error('❌ [WEBVIEW] URL 파싱 실패:', error);
                    }
                  } else if (
                    data.url.includes('daeyeohaeyoung://login/signup')
                  ) {
                    console.log('📝 [WEBVIEW] 회원가입 필요 딥링크 처리');
                    try {
                      const urlObj = new URL(data.url);
                      const tempToken = urlObj.searchParams.get('temp_token');

                      if (tempToken) {
                        await AsyncStorage.setItem('temp_token', tempToken);
                        console.log('💾 [WEBVIEW] temp_token 저장 완료');
                      }
                    } catch (error) {
                      console.error('❌ [WEBVIEW] URL 파싱 실패:', error);
                    }

                    setShowWebView(false);
                    router.push('/signup');
                    return;
                  }

                  setShowWebView(false);
                } else if (data.type === 'login_success') {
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
                  
                  // React Native로 메시지 전송 (환경별 처리)
                  if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'deep_link_detected',
                      url: currentUrl
                    }));
                  }
                  return;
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
              setInterval(checkForDeepLink, 50);
              
              // window.location.href 변경 감지
              let lastUrl = window.location.href;
              const urlObserver = new MutationObserver(() => {
                if (window.location.href !== lastUrl) {
                  lastUrl = window.location.href;
                  console.log('URL 변경 감지:', lastUrl);
                  checkForDeepLink();
                }
              });
              
              // DOM 변경 감지 시작
              urlObserver.observe(document, { subtree: true, childList: true });
              
              // window.location.href 직접 감지
              const originalPushState = history.pushState;
              const originalReplaceState = history.replaceState;
              
              history.pushState = function() {
                originalPushState.apply(history, arguments);
                setTimeout(() => {
                  if (window.location.href !== lastUrl) {
                    lastUrl = window.location.href;
                    console.log('pushState URL 변경 감지:', lastUrl);
                    checkForDeepLink();
                  }
                }, 0);
              };
              
              history.replaceState = function() {
                originalReplaceState.apply(history, arguments);
                setTimeout(() => {
                  if (window.location.href !== lastUrl) {
                    lastUrl = window.location.href;
                    console.log('replaceState URL 변경 감지:', lastUrl);
                    checkForDeepLink();
                  }
                }, 0);
              };
              
              // 페이지 내 링크 클릭 감지
              document.addEventListener('click', function(event) {
                const target = event.target;
                if (target && target.href && target.href.includes('daeyeohaeyoung://')) {
                  console.log('링크 클릭으로 딥링크 감지:', target.href);
                  event.preventDefault();
                  
                  if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'deep_link_detected',
                      url: target.href
                    }));
                  }
                }
              });
              
              // 메타 리프레시 감지
              const metaRefresh = document.querySelector('meta[http-equiv="refresh"]');
              if (metaRefresh) {
                const content = metaRefresh.getAttribute('content');
                if (content && content.includes('daeyeohaeyoung://')) {
                  console.log('메타 리프레시로 딥링크 감지:', content);
                  
                  if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({
                      type: 'deep_link_detected',
                      url: content.split('url=')[1] || content
                    }));
                  }
                }
              }
              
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

              // 페이지 로드 후 딥링크 체크를 위한 추가 JavaScript 실행
              setTimeout(() => {
                console.log('🔍 [WEBVIEW] 추가 딥링크 체크 실행');
              }, 1000);
            }}
            onError={(error) => {
              console.error('❌ [WEBVIEW] 에러:', error);

              // daeyeohaeyoung:// URL로 인한 에러 감지
              if (error.nativeEvent && error.nativeEvent.description) {
                const errorDesc = error.nativeEvent.description;
                console.log('🔍 [WEBVIEW] 에러 설명:', errorDesc);

                if (errorDesc.includes('daeyeohaeyoung://')) {
                  console.log('🔗 [WEBVIEW] 에러에서 딥링크 감지:', errorDesc);

                  // URL 추출 시도
                  const urlMatch = errorDesc.match(/daeyeohaeyoung:\/\/[^\s]+/);
                  if (urlMatch) {
                    const deepLinkUrl = urlMatch[0];
                    console.log('🔗 [WEBVIEW] 추출된 딥링크:', deepLinkUrl);

                    // Expo Go 환경에서는 exp://로 변환하여 처리
                    if (isExpoGo()) {
                      console.log('📱 [WEBVIEW] Expo Go 환경 - exp://로 변환');
                      const expoUrl = convertToExpoDeepLink(deepLinkUrl);
                      console.log('🔄 [WEBVIEW] 변환된 URL:', expoUrl);

                      // 변환된 URL로 딥링크 열기
                      Linking.openURL(expoUrl)
                        .then(() => {
                          console.log('✅ [WEBVIEW] exp:// 딥링크 열기 성공');
                        })
                        .catch((error) => {
                          console.error(
                            '❌ [WEBVIEW] exp:// 딥링크 열기 실패:',
                            error
                          );
                        });
                      setShowWebView(false);
                      return;
                    }

                    // 네이티브 빌드에서는 기존 로직 그대로 처리
                    console.log('📱 [WEBVIEW] 네이티브 빌드 - 직접 처리');
                    if (
                      deepLinkUrl.includes('daeyeohaeyoung://login/success')
                    ) {
                      console.log('✅ [WEBVIEW] 로그인 성공 딥링크 감지');
                      try {
                        const urlObj = new URL(deepLinkUrl);
                        const accessToken =
                          urlObj.searchParams.get('access_token');
                        const refreshToken =
                          urlObj.searchParams.get('refresh_token');

                        if (accessToken && refreshToken) {
                          console.log(
                            '✅ [WEBVIEW] URL에서 로그인 토큰 추출 성공'
                          );
                          setShowWebView(false);
                          handleKakaoLoginSuccess(accessToken, refreshToken);
                          return;
                        }
                      } catch (error) {
                        console.error('❌ [WEBVIEW] URL 파싱 실패:', error);
                      }
                      setShowWebView(false);
                    } else if (
                      deepLinkUrl.includes('daeyeohaeyoung://login/signup')
                    ) {
                      console.log('📝 [WEBVIEW] 회원가입 필요 딥링크 감지');
                      try {
                        const urlObj = new URL(deepLinkUrl);
                        const tempToken = urlObj.searchParams.get('temp_token');

                        if (tempToken) {
                          console.log(
                            '📝 [WEBVIEW] URL에서 temp_token 추출:',
                            tempToken.substring(0, 20) + '...'
                          );
                          AsyncStorage.setItem('temp_token', tempToken).then(
                            () => {
                              console.log('💾 [WEBVIEW] temp_token 저장 완료');
                            }
                          );
                        }
                      } catch (error) {
                        console.error('❌ [WEBVIEW] URL 파싱 실패:', error);
                      }

                      setShowWebView(false);
                      router.push('/signup');
                    } else {
                      console.log(
                        '❓ [WEBVIEW] 알 수 없는 딥링크:',
                        deepLinkUrl
                      );
                      setShowWebView(false);
                    }
                  }
                }
              }
            }}
          />
        </View>
      </Modal>
    </View>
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
    justifyContent: 'center',
    alignItems: 'center',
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
    width: '100%',
    maxWidth: 400,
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
    alignItems: 'center',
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
  autoLoginSection: {
    marginTop: 24,
    marginBottom: 16,
    alignItems: 'center',
  },
  clearAutoLoginButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  clearAutoLoginText: {
    fontSize: 12,
    color: '#6C757D',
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
