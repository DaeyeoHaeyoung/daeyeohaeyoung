import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, CheckCircle } from 'lucide-react-native';
import { postRequest } from '@/api/requests';
import { useAuth } from '@/stores/authStore';
import AsyncStorage from '@react-native-async-storage/async-storage';
// 전자서명 키 생성은 홈페이지에서 백그라운드로 처리
import Colors from '@/constants/Theme';
import Button from '@/components/Button';
import Stepper from '@/components/Stepper';
import Input from '@/components/Input';
import AppText from '@/components/AppText';
import Header from '@/components/Header';

const Text = AppText;

export default function SignupScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [tempToken, setTempToken] = useState<string | null>(null);
  const totalSteps = 2; // 이메일, 전화번호만

  // 회원가입 폼 데이터 (사용자 입력값)
  const [formData, setFormData] = useState({
    email: '',
    phoneNumber: '',
    accountNumber: '1234567890', // 계좌 관련은 더미 유지 (나중에 구현)
    bankCode: '001',
    verificationCode: '123456',
  });

  const steps = [
    {
      id: 1,
      title: '이메일 등록',
      description: '계정 생성을 위한 이메일을 입력해주세요',
    },
    {
      id: 2,
      title: '전화번호 인증',
      description: '본인 확인을 위한 전화번호 인증',
    },
    {
      id: 3,
      title: '전자서명 설정',
      description: '안전한 거래를 위한 전자서명 키쌍 생성',
    },
  ];

  const stepNames = ['이메일', '전화번호'];

  // temp_token 로드
  useEffect(() => {
    const loadTempToken = async () => {
      try {
        const token = await AsyncStorage.getItem('temp_token');
        if (token) {
          setTempToken(token);
          console.log('📝 temp_token 로드됨:', token.substring(0, 20) + '...');
        } else {
          console.warn('⚠️ temp_token이 없습니다. 로그인 페이지로 이동합니다.');
          Alert.alert(
            '인증 필요',
            '회원가입을 위해 먼저 로그인을 진행해주세요.',
            [{ text: '확인', onPress: () => router.replace('/login') }]
          );
        }
      } catch (error: any) {
        console.error('temp_token 로드 실패:', error);
      }
    };

    loadTempToken();
  }, [router]);

  // temp_token 저장 함수 (login.tsx에서 호출될 수 있도록)
  const saveTempToken = async (token: string) => {
    try {
      await AsyncStorage.setItem('temp_token', token);
      setTempToken(token);
      console.log('💾 temp_token 저장됨');
    } catch (error: any) {
      console.error('temp_token 저장 실패:', error);
    }
  };

  // 폼 데이터 업데이트 함수
  const updateFormData = (field: string, value: string) => {
    // 전화번호 자동 포맷팅
    if (field === 'phoneNumber') {
      // 숫자만 추출
      const numbers = value.replace(/[^0-9]/g, '');
      // 010-1234-5678 형식으로 포맷팅
      let formatted = numbers;
      if (numbers.length > 3) {
        formatted = numbers.slice(0, 3) + '-' + numbers.slice(3);
      }
      if (numbers.length > 7) {
        formatted =
          numbers.slice(0, 3) +
          '-' +
          numbers.slice(3, 7) +
          '-' +
          numbers.slice(7, 11);
      }
      value = formatted;
    }

    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleNext = async () => {
    // 현재 단계 validation
    if (currentStep === 1) {
      if (!formData.email.trim()) {
        Alert.alert('입력 오류', '이메일을 입력해주세요.');
        return;
      }
      if (!formData.email.includes('@')) {
        Alert.alert('입력 오류', '올바른 이메일 형식을 입력해주세요.');
        return;
      }
    } else if (currentStep === 2) {
      if (!formData.phoneNumber.trim()) {
        Alert.alert('입력 오류', '전화번호를 입력해주세요.');
        return;
      }
      if (formData.phoneNumber.length < 10) {
        Alert.alert('입력 오류', '올바른 전화번호를 입력해주세요.');
        return;
      }
    }

    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      // 마지막 단계: 회원가입 API 호출
      await handleSignupSubmit();
    }
  };

  // 전자서명 키 생성은 홈페이지에서 백그라운드로 처리

  const handleSignupSubmit = async () => {
    try {
      setIsLoading(true);
      console.log('🚀 회원가입 프로세스 시작...');

      // 회원가입 API 호출 (전자서명 키는 홈페이지에서 백그라운드로 생성)
      console.log('📝 회원가입 API 호출 시작...');
      console.log('📝 사용자 입력 데이터:', formData);

      // 임시토큰 상세 정보
      console.log('🔑 [TEMP_TOKEN] 상태:', tempToken ? '존재함' : '❌ 없음');
      if (tempToken) {
        console.log('🔑 [TEMP_TOKEN] 길이:', tempToken.length);
        console.log(
          '🔑 [TEMP_TOKEN] 앞부분:',
          tempToken.substring(0, 30) + '...'
        );
        console.log(
          '🔑 [TEMP_TOKEN] 뒷부분:',
          '...' + tempToken.substring(-30)
        );

        // JWT 디코딩 시도 (헤더 부분만)
        try {
          const parts = tempToken.split('.');
          console.log('🔑 [TEMP_TOKEN] JWT 구조:', `${parts.length}개 파트`);
          if (parts.length >= 2) {
            const header = JSON.parse(atob(parts[0]));
            const payload = JSON.parse(atob(parts[1]));
            console.log('🔑 [TEMP_TOKEN] 헤더:', header);
            console.log(
              '🔑 [TEMP_TOKEN] 만료시간:',
              new Date(payload.exp * 1000).toISOString()
            );
            console.log('🔑 [TEMP_TOKEN] 주체:', payload.sub);
            console.log('🔑 [TEMP_TOKEN] 역할:', payload.role);
          }
        } catch (e) {
          console.log(
            '🔑 [TEMP_TOKEN] JWT 파싱 실패:',
            e instanceof Error ? e.message : String(e)
          );
        }
      }

      console.log('🕐 현재 시간:', new Date().toISOString());
      console.log('🆔 이메일 확인:', formData.email);
      console.log('📱 전화번호 확인:', formData.phoneNumber);

      if (!tempToken) {
        throw new Error('temp_token이 없습니다.');
      }

      // API 스펙에 맞는 요청 데이터 (email, phoneNumber만)
      const requestData = {
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.replace(/[^0-9]/g, ''), // 하이픈 제거하고 숫자만
      };

      console.log('📡 API 요청 데이터:', requestData);
      console.log('📡 API 요청 URL:', '/v1/users/signup');

      // 회원가입 API 호출 (temp_token 헤더 포함)
      const response = await postRequest('/v1/users/signup', requestData, {
        headers: {
          temp_token: tempToken,
        },
      });

      console.log('✅ 회원가입 성공:', response);

      // temp_token 삭제
      await AsyncStorage.removeItem('temp_token');
      setTempToken(null);

      // 회원가입 성공 시 토큰 저장 (응답에 토큰이 포함된 경우)
      console.log('🔍 [SIGNUP] 응답 토큰 확인:', {
        hasAccessToken: !!response.accessToken,
        hasRefreshToken: !!response.refreshToken,
        accessToken: response.accessToken
          ? `${response.accessToken.substring(0, 10)}...`
          : 'None',
      });

      if (response.accessToken && response.refreshToken) {
        console.log('✅ [SIGNUP] 토큰 저장 중...');
        login(response.accessToken, response.refreshToken);
        console.log('✅ [SIGNUP] 토큰 저장 완료');

        // 잠시 대기하여 authStore 상태 업데이트 완료 보장
        await new Promise((resolve) => setTimeout(resolve, 300));

        Alert.alert(
          '회원가입 완료',
          '환영합니다! 대여해영 서비스를 이용하실 수 있습니다.\n전자서명 키는 홈페이지에서 자동으로 생성됩니다.',
          [
            {
              text: '확인',
              onPress: () => {
                router.replace('/(tabs)');
              },
            },
          ]
        );
      } else {
        console.log('⚠️ [SIGNUP] 응답에 토큰이 없음 - 로그인 페이지로 이동');
        Alert.alert(
          '회원가입 완료',
          '회원가입이 완료되었습니다. 로그인 페이지로 이동합니다.',
          [
            {
              text: '확인',
              onPress: () => router.replace('/login'),
            },
          ]
        );
      }
    } catch (error: any) {
      console.error('❌ 회원가입 실패:', error);

      // 더 자세한 에러 정보 로깅
      if (error.response) {
        console.error('📡 응답 상태:', error.response.status);
        console.error(
          '📡 응답 데이터:',
          JSON.stringify(error.response.data, null, 2)
        );
        console.error(
          '📡 응답 헤더:',
          JSON.stringify(error.response.headers, null, 2)
        );
        console.error(
          '📡 에러 전체 정보:',
          JSON.stringify(
            {
              status: error.response.status,
              statusText: error.response.statusText,
              data: error.response.data,
              config: {
                url: error.config?.url,
                method: error.config?.method,
                headers: error.config?.headers,
                data: error.config?.data,
              },
            },
            null,
            2
          )
        );
      } else if (error.request) {
        console.error('📡 요청 전송됨, 응답 없음:', error.request);
      } else {
        console.error('📡 요청 설정 에러:', error.message);
      }

      Alert.alert(
        '회원가입 실패',
        `회원가입 중 오류가 발생했습니다.\n${
          error.response?.data?.message || error.message || '알 수 없는 오류'
        }`,
        [{ text: '확인' }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      router.back();
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>이메일 주소를 입력해주세요</Text>
            <Text style={styles.stepDescription}>
              로그인 시 사용할 이메일 주소를 입력해주세요
            </Text>
            <Input
              placeholder="example@email.com"
              variant="filled"
              keyboardType="email-address"
              value={formData.email}
              onChangeText={(text) => updateFormData('email', text)}
            />
            <Text style={styles.helperText}>
              • 올바른 이메일 형식으로 입력해주세요{'\n'}• 이메일 인증 메일이
              발송됩니다
            </Text>
          </View>
        );
      case 2:
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>전화번호를 입력해주세요</Text>
            <Text style={styles.stepDescription}>
              본인 확인을 위한 휴대폰 번호를 입력해주세요
            </Text>
            <Input
              placeholder="010-1234-5678"
              variant="filled"
              keyboardType="phone-pad"
              value={formData.phoneNumber}
              onChangeText={(text) => updateFormData('phoneNumber', text)}
            />
            <Button
              title="인증번호 발송"
              onPress={() => {
                // TODO: 인증번호 발송 API 호출
                console.log('인증번호 발송:', formData.phoneNumber);
              }}
              variant="primary"
              size="small"
              fullWidth
            />
            <Input
              placeholder="인증번호 6자리"
              variant="filled"
              keyboardType="numeric"
              maxLength={6}
              value={formData.verificationCode}
              onChangeText={(text) => updateFormData('verificationCode', text)}
            />
            <Text style={styles.helperText}>
              • SMS로 인증번호가 발송됩니다{'\n'}• 3분 내에 입력해주세요
            </Text>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header
        title="회원가입"
        left={
          <TouchableOpacity style={styles.backButton} onPress={handleBack}>
            <ChevronLeft size={24} color="#333333" />
          </TouchableOpacity>
        }
      />

      {/* 진행률 */}
      <Stepper steps={stepNames} currentStep={currentStep - 1} />

      {/* 단계 정보 */}
      <View style={styles.stepInfo}>
        <Text style={styles.stepNumber}>STEP {currentStep}</Text>
        <Text style={styles.stepTitleMain}>{steps[currentStep - 1].title}</Text>
        <Text style={styles.stepDescriptionMain}>
          {steps[currentStep - 1].description}
        </Text>
      </View>

      {/* 컨텐츠 */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {renderStepContent()}
      </ScrollView>

      {/* 하단 버튼 */}
      <View style={styles.bottomContainer}>
        <Button
          title={
            isLoading
              ? '처리 중...'
              : currentStep === totalSteps
              ? '회원가입 완료'
              : '다음'
          }
          onPress={handleNext}
          variant="primary"
          size="large"
          fullWidth
          disabled={isLoading}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  backButton: {
    padding: 8,
  },
  stepInfo: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  stepNumber: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: 4,
  },
  stepTitleMain: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333333',
    marginBottom: 8,
  },
  stepDescriptionMain: {
    fontSize: 16,
    color: '#666666',
    lineHeight: 24,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  stepContent: {
    paddingBottom: 40,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  stepDescription: {
    fontSize: 16,
    color: '#666666',
    marginBottom: 24,
    lineHeight: 24,
  },
  verificationCard: {
    backgroundColor: '#F0F9FF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
  },
  verificationTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginTop: 12,
    marginBottom: 8,
  },
  verificationText: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 20,
  },
  helperText: {
    fontSize: 14,
    color: '#9CA3AF',
    lineHeight: 20,
    marginTop: 8,
  },
  bottomContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  keyGenerationBox: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 20,
    marginVertical: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  keyGenerationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  keyGenerationDescription: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
    marginBottom: 16,
  },
  keyStatusSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9F4',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#22C55E',
  },
  keyStatusSuccessText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#16A34A',
    marginLeft: 8,
  },
  loadingContainer: {
    marginTop: 12,
    padding: 16,
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#D97706',
    textAlign: 'center',
  },
  autoGenerationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EBF8FF',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  autoGenerationText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1E40AF',
    marginLeft: 8,
    flex: 1,
  },
});
