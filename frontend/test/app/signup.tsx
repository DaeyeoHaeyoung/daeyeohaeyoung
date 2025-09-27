import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ChevronLeft,
  CheckCircle,
  CreditCard,
  Send,
} from 'lucide-react-native';
import { postRequest } from '@/api/requests';
import { useAuth } from '@/stores/authStore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  requestMicroDeposit,
  verifyMicroDeposit,
} from '@/api/bankVerification';
import { getAccountInfo } from '@/utils/accountMapping';
// 전자서명 키 생성은 홈페이지에서 백그라운드로 처리
import Colors from '@/constants/Theme';
import Button from '@/components/Button';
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
  const totalSteps = 4; // 이메일, 전화번호, 계좌등록, 1원송금인증

  // 회원가입 폼 데이터 (기본값 설정 - user33 계정)
  const [formData, setFormData] = useState({
    email: 'user33@ssafy.co.kr',
    phoneNumber: '010-5131-3691',
    accountNumber: '0016304022571077',
    bankCode: '001', // 한국은행
    accountHolderName: '길태은',
    verificationCode: '123456',
    depositVerificationCode: '', // 4자리 인증코드
    userKey: '58b3c9f8-4f57-4e38-98bb-75283d928360', // 기본 userKey (user33)
  });

  // 은행 목록
  const bankList = [
    { code: '001', name: '한국은행' },
    { code: '002', name: '산업은행' },
    { code: '003', name: '기업은행' },
    { code: '004', name: '국민은행' },
    { code: '007', name: '수협중앙회' },
    { code: '008', name: '수출입은행' },
    { code: '011', name: '농협은행' },
    { code: '012', name: '지역농축협' },
    { code: '020', name: '우리은행' },
    { code: '023', name: 'SC제일은행' },
    { code: '027', name: '한국씨티은행' },
    { code: '031', name: '대구은행' },
    { code: '032', name: '부산은행' },
    { code: '034', name: '광주은행' },
    { code: '035', name: '제주은행' },
    { code: '037', name: '전북은행' },
    { code: '039', name: '경남은행' },
    { code: '045', name: '새마을금고' },
    { code: '048', name: '신협' },
    { code: '050', name: '상호저축은행' },
    { code: '052', name: '모간스탠리은행' },
    { code: '054', name: 'HSBC은행' },
    { code: '055', name: '도이치은행' },
    { code: '057', name: 'JP모간체이스은행' },
    { code: '058', name: '미즈호은행' },
    { code: '059', name: '미쓰비시도쿄UFJ은행' },
    { code: '060', name: 'BOA은행' },
    { code: '071', name: '우체국' },
    { code: '081', name: 'KEB하나은행' },
    { code: '088', name: '신한은행' },
    { code: '089', name: '케이뱅크' },
    { code: '090', name: '카카오뱅크' },
    { code: '092', name: '토스뱅크' },
  ];

  const [isSendingDeposit, setIsSendingDeposit] = useState(false);
  const [depositSent, setDepositSent] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<
    'pending' | 'verified' | 'failed'
  >('pending');

  const steps = [
    {
      id: 1,
      title: '이메일 등록',
      description: '계정 생성을 위한 이메일을 입력해주세요',
    },
    {
      id: 2,
      title: '전화번호 입력',
      description: '전화번호를 입력해주세요',
    },
    {
      id: 3,
      title: '계좌 등록',
      description: '거래를 위한 본인 계좌를 등록해주세요',
    },
    {
      id: 4,
      title: '1원 송금 인증',
      description: '"대여해영 OOOO"형태의\n4자리 번호를 입력해주세요',
    },
  ];

  const stepNames = ['이메일', '전화번호', '계좌등록', '송금인증'];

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
    // 계좌번호 숫자만 허용
    else if (field === 'accountNumber') {
      value = value.replace(/[^0-9]/g, '');

      // 계좌번호가 변경되면 해당하는 userKey 자동 매핑
      if (value.length >= 10) {
        // 계좌번호가 충분히 입력되었을 때만 매핑
        const accountInfo = getAccountInfo(value);
        if (accountInfo) {
          console.log('🔑 [ACCOUNT MAPPING] 계좌번호 매핑됨:', {
            accountNumber: value,
            userKey: accountInfo.userKey,
            userName: accountInfo.userName,
            role: accountInfo.role,
          });

          setFormData((prev) => ({
            ...prev,
            [field]: value,
            userKey: accountInfo.userKey,
            accountHolderName: accountInfo.userName, // 예금주명도 자동 설정
          }));
          return;
        } else {
          console.warn('⚠️ [ACCOUNT MAPPING] 매핑되지 않은 계좌번호:', value);
        }
      }
    }
    // 인증코드 4자리 숫자만 허용
    else if (field === 'depositVerificationCode') {
      value = value.replace(/[^0-9]/g, '').slice(0, 4); // 4자리로 제한
    }

    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // 1원 송금 요청 함수
  const handleSendDeposit = async () => {
    try {
      setIsSendingDeposit(true);

      console.log('1원 송금 요청:', {
        bankCode: formData.bankCode,
        accountNumber: formData.accountNumber,
        accountHolderName: formData.accountHolderName,
        email: formData.email,
      });

      // 실제 API 호출
      const response = await requestMicroDeposit(
        formData.accountNumber,
        formData.email
      );

      // API 응답 처리 (시연용으로 FAILED, PENDING도 성공으로 처리)
      if (
        response.data.status === 'SUCCESS' ||
        response.data.status === 'COMPLETED' ||
        response.data.status === 'FAILED' || // 시연용: 실패도 성공으로 처리
        response.data.status === 'PENDING' // 시연용: 대기 상태도 성공으로 처리
      ) {
        setDepositSent(true);
        const statusMessage =
          response.data.status === 'FAILED'
            ? '시연용으로 송금 처리되었습니다.'
            : response.data.status === 'PENDING'
            ? '1원 송금이 진행 중입니다.'
            : '입력하신 계좌로 1원을 송금했습니다.';

        Alert.alert(
          '송금 완료',
          `${statusMessage}\n계좌: ${response.data.accountNoMasked}\n다음 단계에서 검증을 진행해주세요.`,
          [
            {
              text: '확인',
              onPress: () => {
                // 1원 송금 완료 후 Step4로 이동
                setCurrentStep(4);
              },
            },
          ]
        );
      } else {
        // 송금 실패 처리
        const errorMsg =
          response.data.errorMessage || '알 수 없는 오류가 발생했습니다.';
        Alert.alert(
          '송금 실패',
          `솨예: ${errorMsg}\n\n계좌 정보를 다시 확인해주세요.`,
          [{ text: '확인' }]
        );
      }
    } catch (error: any) {
      console.error('1원 송금 실패:', error);

      let errorMessage = '송금 요청 중 오류가 발생했습니다.';

      // API 에러 메시지 추출
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.data?.errorMessage) {
        errorMessage = error.response.data.data.errorMessage;
      } else if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert('송금 실패', `${errorMessage}\n\n다시 시도해주세요.`, [
        { text: '확인' },
      ]);
    } finally {
      setIsSendingDeposit(false);
    }
  };

  // 계좌 조회 페이지로 이동 (계좌 정보 전달)
  const handleAccountInquiry = () => {
    // 현재 입력된 계좌 정보를 URL 파라미터로 전달
    const accountInfo = getAccountInfo(formData.accountNumber);
    if (accountInfo) {
      console.log('🔍 [ACCOUNT INQUIRY] 계좌 조회 페이지로 이동:', {
        accountNumber: formData.accountNumber,
        userKey: formData.userKey,
        userName: formData.accountHolderName,
      });

      // 계좌 정보를 AsyncStorage에 임시 저장하여 계좌조회 페이지에서 사용
      AsyncStorage.setItem(
        'current_account_info',
        JSON.stringify({
          accountNumber: formData.accountNumber,
          userKey: formData.userKey,
          userName: formData.accountHolderName,
          bankCode: formData.bankCode,
        })
      );
    }

    router.push('/account-inquiry');
  };

  // 개별 입력 박스 포커스 관리
  const [focusedIndex, setFocusedIndex] = useState(0);
  const inputRefs = [
    React.useRef<any>(null),
    React.useRef<any>(null),
    React.useRef<any>(null),
    React.useRef<any>(null),
  ];

  // 개별 박스 입력 처리
  const handleCodeInput = (value: string, index: number) => {
    const currentCode = formData.depositVerificationCode.split('');

    // 숫자만 허용
    const numericValue = value.replace(/[^0-9]/g, '');
    if (numericValue.length > 1) return; // 한 자리만 허용

    currentCode[index] = numericValue;
    const newCode = currentCode.join('');
    updateFormData('depositVerificationCode', newCode);

    // 입력 후 다음 칸으로 이동
    if (numericValue && index < 3) {
      setFocusedIndex(index + 1);
      setTimeout(() => {
        inputRefs[index + 1].current?.focus();
      }, 50);
    }

    console.log('🔢 입력 상태:', {
      index,
      inputValue: numericValue,
      currentCode,
      newCode,
      codeLength: newCode.length,
    });
  };

  // 백스페이스 처리
  const handleCodeKeyPress = (key: string, index: number) => {
    if (key === 'Backspace') {
      const currentCode = formData.depositVerificationCode.split('');

      if (currentCode[index]) {
        // 현재 칸에 값이 있으면 삭제
        currentCode[index] = '';
      } else if (index > 0) {
        // 현재 칸이 비어있으면 이전 칸으로 이동하고 삭제
        currentCode[index - 1] = '';
        setFocusedIndex(index - 1);
        setTimeout(() => {
          inputRefs[index - 1].current?.focus();
        }, 50);
      }

      const newCode = currentCode.join('');
      updateFormData('depositVerificationCode', newCode);
    }
  };

  // 1원 송금 검증 함수
  const handleVerification = async () => {
    // 4자리가 모두 입력되었는지 확인
    if (formData.depositVerificationCode.length !== 4) {
      console.log('❌ 검증 실패: 4자리가 모두 입력되지 않음', {
        currentLength: formData.depositVerificationCode.length,
        code: formData.depositVerificationCode,
      });
      Alert.alert('입력 오류', '4자리 인증코드를 모두 입력해주세요.');
      return;
    }

    try {
      console.log('검증 요청:', {
        accountNo: formData.accountNumber,
        email: formData.email,
        authCode: formData.depositVerificationCode,
      });

      // 실제 검증 API 호출
      const response = await verifyMicroDeposit(
        formData.accountNumber,
        formData.email,
        formData.depositVerificationCode
      );

      // API 응답 처리
      if (
        response.data.status === 'SUCCESS' ||
        response.data.status === 'COMPLETED' ||
        response.data.status === 'VERIFIED'
      ) {
        setVerificationStatus('verified');
        Alert.alert(
          '검증 완료',
          '인증코드 검증이 완료되었습니다!\n회원가입을 진행합니다.',
          [
            {
              text: '확인',
              onPress: () => {
                // 검증 완료 후 회원가입 진행
                handleSignupSubmit();
              },
            },
          ]
        );
      } else {
        setVerificationStatus('failed');
        const errorMsg =
          response.data.errorMessage || '인증코드가 일치하지 않습니다.';
        Alert.alert('검증 실패', errorMsg);
      }
    } catch (error: any) {
      console.error('검증 실패:', error);
      setVerificationStatus('failed');

      let errorMessage = '검증 요청 중 오류가 발생했습니다.';

      // API 에러 메시지 추출
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.data?.errorMessage) {
        errorMessage = error.response.data.data.errorMessage;
      } else if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert('검증 실패', `${errorMessage}\n\n다시 시도해주세요.`);
    }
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
    } else if (currentStep === 3) {
      if (!formData.bankCode) {
        Alert.alert('입력 오류', '은행을 선택해주세요.');
        return;
      }
      if (!formData.accountNumber.trim()) {
        Alert.alert('입력 오류', '계좌번호를 입력해주세요.');
        return;
      }
      if (!formData.accountHolderName.trim()) {
        Alert.alert('입력 오류', '예금주명을 입력해주세요.');
        return;
      }
      // Step3 완료 시 1원 송금 실행
      await handleSendDeposit();
      return; // 1원 송금 완료 후 자동으로 Step4로 이동
    } else if (currentStep === 4) {
      if (verificationStatus !== 'verified') {
        Alert.alert('인증 오류', '먼저 1원 송금 검증을 완료해주세요.');
        return;
      }
      // Step 4에서 검증 완료 후 회원가입 진행
      await handleSignupSubmit();
      return;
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

      // API 스펙에 맞는 요청 데이터 (email, phoneNumber, accountNo)
      const requestData = {
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.replace(/[^0-9]/g, ''), // 하이픈 제거하고 숫자만
        accountNo: formData.accountNumber, // 계좌번호 추가
      };

      console.log('📡 API 요청 데이터:', requestData);
      console.log('📡 API 요청 URL:', '/v1/users/signup');
      console.log('📡 계좌번호 확인:', {
        accountNumber: formData.accountNumber,
        accountNo: formData.accountNumber,
        isEmpty: !formData.accountNumber,
        length: formData.accountNumber?.length,
      });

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
        hasAccessToken: !!response.data.accessToken,
        hasRefreshToken: !!response.data.refreshToken,
        accessToken: response.data.accessToken
          ? `${response.data.accessToken.substring(0, 10)}...`
          : 'None',
      });

      if (response.data.accessToken && response.data.refreshToken) {
        console.log('✅ [SIGNUP] 토큰 저장 중...');
        login(response.data.accessToken, response.data.refreshToken);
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
            <Input
              placeholder="example@email.com"
              variant="filled"
              keyboardType="email-address"
              value={formData.email}
              onChangeText={(text) => updateFormData('email', text)}
            />
            <Text style={styles.helperText}>
              • 올바른 이메일 형식으로 입력해주세요
            </Text>
          </View>
        );
      case 2:
        return (
          <View style={styles.stepContent}>
            <Input
              placeholder="010-1234-5678"
              variant="filled"
              keyboardType="phone-pad"
              value={formData.phoneNumber}
              onChangeText={(text) => updateFormData('phoneNumber', text)}
            />

            <Text style={styles.helperText}>
              • 본인 명의의 전화번호를 입력해주세요
            </Text>
          </View>
        );
      case 3:
        return (
          <View style={styles.stepContent}>
            {/* 은행 선택 */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>은행</Text>
              <TouchableOpacity
                style={styles.bankSelector}
                onPress={() => {
                  // TODO: 은행 선택 모달 열기
                  Alert.alert(
                    '은행 선택',
                    '은행 선택 모달이 여에 만들어질 예정입니다.\n현재는 한국은행이 기본 선택됩니다.',
                    [
                      {
                        text: '확인',
                        onPress: () => updateFormData('bankCode', '001'),
                      },
                    ]
                  );
                }}
              >
                <CreditCard size={20} color="#666666" />
                <Text style={styles.bankSelectorText}>
                  {formData.bankCode
                    ? bankList.find((bank) => bank.code === formData.bankCode)
                        ?.name || '은행 선택'
                    : '은행을 선택해주세요'}
                </Text>
                <ChevronLeft
                  size={20}
                  color="#666666"
                  style={{ transform: [{ rotate: '180deg' }] }}
                />
              </TouchableOpacity>
            </View>

            {/* 계좌번호 */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>계좌번호</Text>
              <Input
                placeholder="계좌번호를 입력해주세요"
                variant="filled"
                keyboardType="numeric"
                value={formData.accountNumber}
                onChangeText={(text) => updateFormData('accountNumber', text)}
              />
            </View>

            {/* 예금주명 */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>예금주명</Text>
              <Input
                placeholder="예금주명을 입력해주세요"
                variant="filled"
                value={formData.accountHolderName}
                onChangeText={(text) =>
                  updateFormData('accountHolderName', text)
                }
              />
            </View>

            <Text style={styles.helperText}>
              • 본인 명의의 계좌만 등록 가능합니다{'\n'}• 입력한 정보는 1원 송금
              인증에 사용됩니다
            </Text>
          </View>
        );
      case 4:
        return (
          <View style={styles.stepContent}>
            {/* 인증코드 입력 */}
            <View style={styles.verificationSection}>
              <Text style={styles.verificationLabel}>인증코드 4자리</Text>

              <View style={styles.codeInputContainer}>
                {[0, 1, 2, 3].map((index) => (
                  <TextInput
                    key={index}
                    ref={inputRefs[index]}
                    style={[
                      styles.codeBox,
                      focusedIndex === index && styles.codeBoxFocused,
                    ]}
                    value={formData.depositVerificationCode[index] || ''}
                    onChangeText={(text) => handleCodeInput(text, index)}
                    onKeyPress={({ nativeEvent }) =>
                      handleCodeKeyPress(nativeEvent.key, index)
                    }
                    onFocus={() => setFocusedIndex(index)}
                    keyboardType="numeric"
                    maxLength={1}
                    textAlign="center"
                    returnKeyType="next"
                    blurOnSubmit={false}
                  />
                ))}
              </View>

              <Button
                title={
                  verificationStatus === 'verified' ? '검증 완료됨' : '검증하기'
                }
                onPress={handleVerification}
                variant={
                  verificationStatus === 'verified' ? 'secondary' : 'primary'
                }
                size="large"
                fullWidth
                disabled={
                  formData.depositVerificationCode.length !== 4 ||
                  verificationStatus === 'verified'
                }
                icon={
                  verificationStatus === 'verified' ? CheckCircle : undefined
                }
                iconColor={
                  verificationStatus === 'verified' ? Colors.primary : undefined
                }
                iconSize={20}
                style={styles.verificationButton}
              />
            </View>

            {/* 계좌 정보 - 검증 버튼 아래로 이동 */}
            <View style={styles.accountSection}>
              <View style={styles.accountHeader}>
                <CreditCard size={20} color={Colors.primary} />
                <Text style={styles.accountHeaderText}>등록된 계좌</Text>
              </View>
              <View style={styles.accountDetails}>
                <View style={styles.accountRow}>
                  <Text style={styles.accountLabel}>예금주</Text>
                  <Text style={styles.accountValue}>
                    {formData.accountHolderName}
                  </Text>
                </View>
                <View style={styles.accountRow}>
                  <Text style={styles.accountLabel}>계좌번호</Text>
                  <Text style={styles.accountValue}>
                    {formData.accountNumber}
                  </Text>
                </View>
                <View style={styles.accountRow}>
                  <Text style={styles.accountLabel}>은행</Text>
                  <Text style={styles.accountValue}>
                    {
                      bankList.find((bank) => bank.code === formData.bankCode)
                        ?.name
                    }
                  </Text>
                </View>
              </View>
            </View>

            {/* 계좌 조회 버튼 */}
            <TouchableOpacity
              style={styles.accountInquiryButton}
              onPress={handleAccountInquiry}
              activeOpacity={0.8}
            >
              <Text style={styles.accountInquiryButtonText}>
                📊 계좌 조회 보기
              </Text>
            </TouchableOpacity>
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

      {/* 통합된 스크롤뷰 - 스텝 정보와 콘텐츠를 함께 */}
      <ScrollView
        style={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* 단계 정보 */}
        <View style={styles.stepInfoInline}>
          <AppText style={styles.stepNumber}>STEP {currentStep}</AppText>
          <AppText style={styles.stepTitleMain}>
            {steps[currentStep - 1].title}
          </AppText>
          <AppText style={styles.stepDescriptionMain}>
            {steps[currentStep - 1].description}
          </AppText>
        </View>

        {/* 컨텐츠 */}
        <View style={styles.contentInline}>{renderStepContent()}</View>
      </ScrollView>

      {/* 하단 버튼 - Step 4에서는 검증 완료 후에만 표시 */}
      {(currentStep !== 4 || verificationStatus === 'verified') && (
        <View style={styles.bottomContainer}>
          <Button
            title={
              isLoading
                ? '처리 중...'
                : currentStep === 3
                ? '1원 송금 요청'
                : currentStep === 4 && verificationStatus === 'verified'
                ? '회원가입 완료'
                : currentStep === totalSteps
                ? '검증 완료 필요'
                : '다음'
            }
            onPress={handleNext}
            variant="primary"
            size="large"
            fullWidth
            disabled={isLoading}
          />
        </View>
      )}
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
  scrollContainer: {
    flex: 1,
  },
  stepInfoInline: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 32,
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
    marginBottom: 16,
  },
  stepDescriptionMain: {
    fontSize: 16,
    color: '#666666',
    lineHeight: 24,
    paddingTop: 2,
    paddingBottom: 4,
  },
  contentInline: {
    paddingHorizontal: 20,
    paddingBottom: 40,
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
  // 계좌 등록 관련 스타일
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  bankSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  bankSelectorText: {
    flex: 1,
    fontSize: 16,
    color: '#333333',
    marginLeft: 12,
  },
  // 계좌 정보 카드 스타일
  accountInfoCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  accountInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  accountInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginLeft: 8,
  },
  accountInfoContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  accountInfoLabel: {
    fontSize: 14,
    color: '#666666',
    flex: 1,
  },
  accountInfoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333333',
    flex: 2,
    textAlign: 'right',
  },
  // 계좌 조회 버튼 스타일 - 기본적이고 반투명한 형태
  accountInquiryButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountInquiryButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666666',
    textAlign: 'center',
  },
  // 검증 상태 메시지 스타일
  successMessage: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#22C55E',
    alignItems: 'center',
  },
  successText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#16A34A',
  },
  errorMessage: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#EF4444',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
  },
  // 인증코드 입력 스타일
  authCodeInput: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 8,
  },
  authCodeHelper: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 8,
  },
  // 새로운 깔끔한 스타일들
  depositNotification: {
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  depositTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  depositDescription: {
    fontSize: 14,
    color: '#666666',
    lineHeight: 20,
  },
  accountSection: {
    marginBottom: 32,
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  accountHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginLeft: 8,
  },
  accountDetails: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
  },
  accountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  accountLabel: {
    fontSize: 14,
    color: '#666666',
  },
  accountValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  verificationSection: {
    marginBottom: 24,
  },
  verificationLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 20,
    textAlign: 'center',
  },
  codeInputContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 32,
    gap: 12,
  },
  codeBox: {
    width: 48,
    height: 56,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    color: '#333333',
    textAlign: 'center',
  },
  codeBoxFocused: {
    borderColor: Colors.primary,
    backgroundColor: '#F8FAFF',
  },
  guidanceText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 24,
  },
  verificationButton: {
    marginTop: 8,
  },
});
