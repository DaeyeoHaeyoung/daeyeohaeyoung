import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  ScrollView,
  Platform,
  ActivityIndicator,
  Image,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  QrCode,
  FileText,
  Check,
  Calendar,
  DollarSign,
  Clock,
} from 'lucide-react-native';
import SignatureCapture from 'react-native-signature-canvas';
import QRCode from 'react-native-qrcode-svg';
import Colors from '@/constants/Theme';
import Header from '@/components/Header';
import Button from '@/components/Button';
import Stepper from '@/components/Stepper';
import {
  draftContract,
  issuePickupQR,
  getUploadPresignedUrl,
} from '@/api/rental';
import { registerPublicKey } from '@/api/signature';
import { uploadImageToS3, svgToPngBlob } from '@/api/utils';
import {
  generateKeyPair,
  storePrivateKey,
  storeKeyId,
  getKeyId,
  getPrivateKey,
  signWithPrivateKey,
  signWithPrivateKeyFromData,
  canonicalizeJson,
  sha256Hash,
} from '@/utils/crypto';
import {
  createStandardContract,
  contractToCanonicalJson,
  validateContractData,
  ContractData,
} from '@/utils/contractTemplate';
import Input from '@/components/Input';
import AppText from '@/components/AppText';
import KeyGenerationStatus from '@/components/serverDriven/KeyGenerationStatus';
import { useUser } from '@/stores/userStore';
import { getItem, ItemResponse } from '@/api/itemApi';
import { useImageUrl } from '@/hooks/useImageUrl';

const Text = AppText;

interface RentalQRData {
  itemId: string;
  itemTitle: string;
  itemImage: string;
  ownerName: string;
  rentalFee: string;
  returnDate: string;
  lateFee: string;
  borrowerName: string; // 빌리는 사람
}

export default function QRPaymentScreen() {
  const params = useLocalSearchParams();
  const { postId, itemTitle, itemImage, ownerName, chatRoomId } = params;
  const router = useRouter();
  const { currentUser } = useUser();

  // 빌려주는 사람인지 빌리는 사람인지 구분 (실제로는 사용자 정보로 판단)
  const [userRole, setUserRole] = useState<'lender' | 'borrower'>('lender');
  const [step, setStep] = useState<
    | 'signature'
    | 'qr-generate'
    | 'qr-display'
    | 'qr-scan'
    | 'contract-complete'
    | 'complete'
  >('signature');
  const [showSignature, setShowSignature] = useState(false);
  const [signatureSvg, setSignatureSvg] = useState<string>('');
  const [qrToken, setQrToken] = useState<string>('');
  const [qrUrl, setQrUrl] = useState<string>('');
  const [tokenExpiry, setTokenExpiry] = useState<number>(0);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingKeys, setIsGeneratingKeys] = useState(false);
  const [hasKeyPair, setHasKeyPair] = useState(false);
  const [hasContractCompleted, setHasContractCompleted] = useState(false);
  const hasContractCompletedRef = useRef(false);
  const [qrGenerationFailed, setQrGenerationFailed] = useState(false);

  // hasContractCompleted 상태가 변경될 때 ref도 업데이트
  useEffect(() => {
    hasContractCompletedRef.current = hasContractCompleted;
  }, [hasContractCompleted]);

  // step이 변경될 때 타이머 정리
  useEffect(() => {
    if (step !== 'qr-display' && tokenExpiry > 0) {
      // qr-display 단계가 아니면 타이머를 정리하고 만료 시간을 0으로 설정
      setTokenExpiry(0);
    }
  }, [step]);
  const [rentalId, setRentalId] = useState<string>('');
  const [rentalData, setRentalData] = useState<RentalQRData>({
    itemId: (postId as string) || '1',
    itemTitle: (itemTitle as string) || '물품명을 불러오는 중...',
    itemImage: (itemImage as string) || '',
    ownerName: (ownerName as string) || currentUser.name || '빌려주는 사람',
    rentalFee: '', // 아이템 정보에서 자동 설정
    returnDate: '', // 사용자가 선택해야 함
    lateFee: '', // 아이템 정보에서 자동 설정
    borrowerName: '', // 빌리는 사람은 QR 스캔 후 결정
  });

  const [itemDetails, setItemDetails] = useState<ItemResponse | null>(null);
  const [loadingItemDetails, setLoadingItemDetails] = useState(false);

  // 아이템 이미지 URL 가져오기
  const { imageUrl: itemImageUrl, loading: imageLoading } = useImageUrl(
    itemDetails?.imageKey || null
  );

  // 이미지 로딩 상태 디버깅
  useEffect(() => {
    console.log('🖼️ [QR-PAYMENT] 이미지 상태:', {
      imageKey: itemDetails?.imageKey,
      itemImageUrl,
      imageLoading,
      hasItemDetails: !!itemDetails,
    });
  }, [itemDetails?.imageKey, itemImageUrl, imageLoading, itemDetails]);

  const signatureRef = useRef<any>(null);

  // 대여 기간 계산 함수
  const calculateRentalDays = () => {
    if (!rentalData.returnDate) return 0;

    const startDate = new Date();
    const endDate = new Date(selectedDate);

    // 날짜만 비교하기 위해 시간을 00:00:00으로 설정
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);

    const timeDiff = endDate.getTime() - startDate.getTime();
    const daysDiff = Math.floor(timeDiff / (1000 * 3600 * 24)) + 1; // +1로 시작일 포함

    return Math.max(1, daysDiff); // 최소 1일
  };

  // 총 대여료 계산 함수
  const calculateTotalRentalFee = () => {
    // 반납일이 선택되지 않았으면 null 반환
    if (!rentalData.returnDate) {
      return null;
    }
    const dailyRate =
      itemDetails?.dailyRentAmount || parseInt(rentalData.rentalFee) || 0;
    const days = calculateRentalDays();
    return dailyRate * days;
  };

  // 아이템 상세 정보 조회 (컴포넌트 마운트 시)
  React.useEffect(() => {
    const fetchItemDetails = async () => {
      console.log('🔍 [QR-PAYMENT] 받은 파라미터들:', {
        postId,
        itemTitle,
        itemImage,
        ownerName,
        chatRoomId,
      });

      if (!postId) {
        console.warn('⚠️ [QR-PAYMENT] postId가 없습니다!');
        return;
      }

      try {
        setLoadingItemDetails(true);
        console.log(
          '🔍 [QR-PAYMENT] 아이템 상세 정보 조회 시작:',
          postId,
          '(타입:',
          typeof postId,
          ')'
        );

        const itemData = await getItem(parseInt(postId as string));
        console.log('✅ [QR-PAYMENT] 아이템 상세 정보 조회 완료:', {
          ...itemData,
          imageKey: itemData.imageKey,
          imageUrl: itemData.imageUrl,
        });
        console.log('🔍 [QR-PAYMENT] ownerName 비교:', {
          'API에서 가져온 ownerName': itemData.ownerName,
          'URL 파라미터 ownerName': ownerName,
          'rentalData.ownerName': rentalData.ownerName,
          'currentUser.name': currentUser.name,
        });

        setItemDetails(itemData);

        // 아이템 정보로 대여 데이터 업데이트
        setRentalData((prev) => ({
          ...prev,
          itemTitle: itemData.name || itemData.title, // 물건 이름(name)을 우선 사용
          ownerName: itemData.ownerName || prev.ownerName, // API에서 가져온 ownerName 사용
          rentalFee: itemData.dailyRentAmount.toString(),
          lateFee: itemData.lateFeeAmt.toString(),
          // damageCompAmount는 별도로 저장 (계약서에서 사용)
        }));

        console.log(
          '💰 [QR-PAYMENT] 대여료 자동 설정:',
          itemData.dailyRentAmount
        );
        console.log('⚠️ [QR-PAYMENT] 연체료 자동 설정:', itemData.lateFeeAmt);
        console.log('🛡️ [QR-PAYMENT] 파손보상금:', itemData.damageCompAmount);
      } catch (error) {
        console.error('❌ [QR-PAYMENT] 아이템 상세 정보 조회 실패:', error);

        // 파라미터로 받은 정보로 fallback 처리
        console.log('🔄 [QR-PAYMENT] 파라미터 정보로 fallback 처리');
        setRentalData((prev) => ({
          ...prev,
          itemTitle: (itemTitle as string) || '알 수 없는 물품',
          rentalFee: '10000', // 기본값
          lateFee: '2000', // 기본값
        }));

        // 사용자에게 알림 (덜 강박적으로)
        console.warn('⚠️ [QR-PAYMENT] 아이템 정보 로드 실패, 기본값 사용');
      } finally {
        setLoadingItemDetails(false);
      }
    };

    fetchItemDetails();
  }, [postId]);

  // step이 qr-display가 아닐 때 타이머 정리
  useEffect(() => {
    if (step !== 'qr-display' && tokenExpiry > 0) {
      // qr-display 단계가 아니면 타이머를 정리하고 만료 시간을 0으로 설정
      setTokenExpiry(0);
    }
  }, [step]);

  // QR 자동 생성 useEffect (컴포넌트 최상위 레벨에 배치)
  React.useEffect(() => {
    if (
      step === 'qr-generate' &&
      !qrToken &&
      !isLoading &&
      !qrGenerationFailed
    ) {
      generateQR();
    }
  }, [step, qrToken, isLoading, qrGenerationFailed]);

  // 날짜 선택기 핸들러
  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setSelectedDate(selectedDate);
      const formattedDate = selectedDate.toISOString().split('T')[0]; // YYYY-MM-DD 형식
      setRentalData((prev) => ({ ...prev, returnDate: formattedDate }));
    }
  };

  // 날짜 포맷팅 함수
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    });
  };

  // 전자서명 키쌍 확인 (홈페이지에서 생성된 키 사용)
  const checkAndGenerateKeys = async () => {
    try {
      console.log('🔐 [QR-PAYMENT] 키쌍 확인 시작');
      const keyId = await getKeyId();
      const privateKey = await getPrivateKey();

      if (keyId && privateKey) {
        console.log('✅ [QR-PAYMENT] 기존 키쌍 발견');
        setHasKeyPair(true);
        return true;
      }

      console.log(
        '⏳ [QR-PAYMENT] 키쌍이 없음 - 백그라운드 생성 중, 임시 처리'
      );

      // 키가 없어도 일단 진행 허용 (임시 처리)
      Alert.alert(
        '보안키 생성 중',
        '보안키가 백그라운드에서 생성 중입니다. 대부분의 기능은 사용 가능하며, 전자서명이 필요한 기능은 키 생성 완료 후 이용해주세요.',
        [
          { text: '계속 사용', onPress: () => setHasKeyPair(true) }, // 임시로 허용
          { text: '홈으로', onPress: () => router.push('/(tabs)') },
        ]
      );
      return true; // 진행 허용
    } catch (error) {
      console.error('❌ [QR-PAYMENT] 키쌍 생성/확인 실패:', error);
      Alert.alert(
        '전자서명 설정 실패',
        '전자서명 키 설정 중 오류가 발생했습니다. 다시 시도해주세요.',
        [{ text: '확인' }]
      );
      return false;
    }
  };

  // 2단계: QR 생성 (실제 API 호출)
  const generateQR = async () => {
    try {
      setIsLoading(true);
      setQrGenerationFailed(false); // 재시도 시 실패 상태 초기화
      console.log('🔐 [QR-PAYMENT] QR 생성 시작');

      // 1. 서명 이미지 업로드 (있는 경우)
      let signatureImageKey = '';
      if (signatureSvg) {
        try {
          console.log('📤 [QR-PAYMENT] 빌려주는 사람 서명 이미지 업로드 시작');

          // Presigned URL 발급
          const filename = `signature_${Date.now()}.png`;
          const presignResponse = await getUploadPresignedUrl({
            userId: currentUser.id,
            filename: filename,
          });

          console.log(
            '✅ [QR-PAYMENT] Presigned URL 발급 완료:',
            presignResponse.data
          );

          // SVG를 PNG로 변환 후 업로드
          const pngBlob = await svgToPngBlob(signatureSvg);
          await uploadImageToS3(presignResponse.data.url, pngBlob);
          signatureImageKey = presignResponse.data.key;

          console.log(
            '✅ [QR-PAYMENT] 서명 이미지 업로드 완료:',
            signatureImageKey
          );
        } catch (uploadError) {
          console.warn('⚠️ [QR-PAYMENT] 서명 이미지 업로드 실패:', uploadError);
          // 이미지 업로드 실패해도 계속 진행
        }
      }

      // 2. 입력 데이터 검증
      const contractData: ContractData = {
        itemId: parseInt(rentalData.itemId),
        dueAt: new Date(rentalData.returnDate).toISOString(),
        dailyRentAmount: parseInt(rentalData.rentalFee) || 10000,
        lateFeeAmt: parseInt(rentalData.lateFee) || 2000,
        damageCompAmount: itemDetails?.damageCompAmount || 300000, // 기본값
        sellerId: currentUser.id, // 백엔드 API 호환성을 위해 유지
        imageKey: signatureImageKey,
      };

      console.log('📋 [QR-PAYMENT] 계약 데이터 검증:', contractData);

      // 데이터 유효성 검사
      const validationErrors = validateContractData(contractData);
      if (validationErrors.length > 0) {
        throw new Error(`계약 데이터 오류: ${validationErrors.join(', ')}`);
      }

      // 3. 표준 계약서 생성
      const standardContract = createStandardContract(contractData);
      console.log('📄 [QR-PAYMENT] 표준 계약서 생성:', standardContract);

      // 4. 계약서를 정규화된 JSON으로 변환
      const canonicalJson = contractToCanonicalJson(standardContract);
      console.log('🔐 [QR-PAYMENT] 정규화된 JSON:', canonicalJson);

      // 5. 실제 서명 시점에 키 재확인
      const privateKey = await getPrivateKey();
      const keyId = await getKeyId();

      if (!privateKey || !keyId) {
        // 실제 서명 시점에 키가 없으면 사용자에게 안내
        Alert.alert(
          '전자서명 키 필요',
          '전자서명을 위한 보안키가 아직 준비되지 않았습니다. 잠시 후 다시 시도해주세요.',
          [
            { text: '다시 시도', onPress: () => generateQR() },
            { text: '취소', style: 'cancel' },
          ]
        );
        return;
      }

      // 6. forge에서 직접 정규화된 JSON을 해시+서명
      const userSignature = await signWithPrivateKeyFromData(
        privateKey,
        canonicalJson
      );

      // 7. 백엔드 호환을 위해 해시도 생성 (서버에서 검증용)
      const payloadHash = await sha256Hash(canonicalJson);
      console.log('🔐 [QR-PAYMENT] 페이로드 해시:', payloadHash);
      console.log('✅ [QR-PAYMENT] 전자서명 생성 완료');

      // 5. 계약 초안 제출 (전자서명 포함)
      const draftData = {
        itemId: parseInt(rentalData.itemId),
        dueAt: new Date(rentalData.returnDate).toISOString(),
        dailyRentAmount: parseInt(rentalData.rentalFee) || 10000,
        lateFeeAmt: parseInt(rentalData.lateFee) || 2000,
        damageCompAmount: itemDetails?.damageCompAmount || 300000,
        kid: keyId,
        payloadHash: payloadHash,
        userSigB64u: userSignature,
        imageKey: signatureImageKey,
      };

      console.log('📝 [QR-PAYMENT] 계약 초안 + QR 발급 요청:', draftData);

      // 디버깅: 각 필드 상세 로그
      console.log('=== 🔍 [DEBUG] QR 생성 요청 데이터 상세 ===');
      console.log(
        '📦 itemId:',
        rentalData.itemId,
        '(타입:',
        typeof rentalData.itemId,
        ')'
      );
      console.log('📅 dueAt:', new Date(rentalData.returnDate).toISOString());
      console.log(
        '💰 dailyRentAmount:',
        parseInt(rentalData.rentalFee) || 10000
      );
      console.log('⏰ lateFeeAmt:', parseInt(rentalData.lateFee) || 2000);
      console.log(
        '🛡️ damageCompAmount:',
        itemDetails?.damageCompAmount || 300000
      );
      console.log('🔑 kid:', keyId, '(길이:', keyId?.length, ')');
      console.log(
        '🔐 payloadHash:',
        payloadHash,
        '(길이:',
        payloadHash?.length,
        ')'
      );
      console.log(
        '✍️ userSigB64u:',
        userSignature,
        '(길이:',
        userSignature?.length,
        ')'
      );
      console.log('🖼️ imageKey:', signatureImageKey || 'empty');
      console.log('📊 JSON 크기:', JSON.stringify(draftData).length, '바이트');
      console.log('===============================================');

      const draftResponse = await draftContract(draftData);

      console.log('✅ [QR-PAYMENT] 계약 초안 + QR 발급 완료:', draftResponse);

      // 백엔드 스펙에 따라 draftContract에서 바로 QR 정보 반환
      const newRentalId = draftResponse.data.rentalId;
      const qrUrl = draftResponse.data.qrUrl;
      const expiresAt = draftResponse.data.expiresAt;

      setRentalId(newRentalId);
      setQrUrl(qrUrl);
      setQrToken(qrUrl); // QR 표시용

      // 만료 시간 계산 (초 단위)
      const expireTime = new Date(expiresAt).getTime();
      const currentTime = new Date().getTime();
      const remainingSeconds = Math.max(
        0,
        Math.floor((expireTime - currentTime) / 1000)
      );
      setTokenExpiry(remainingSeconds);

      console.log('🎯 [QR-PAYMENT] QR URL:', qrUrl);
      console.log('⏰ [QR-PAYMENT] 남은 시간:', remainingSeconds, '초');

      // 타이머 시작
      const timer = setInterval(() => {
        setTokenExpiry((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            // 계약 완료 후에는 QR 만료 알람을 표시하지 않음
            if (!hasContractCompletedRef.current) {
              Alert.alert(
                'QR 만료',
                'QR 코드가 만료되었습니다. 새로 생성해주세요.'
              );
              setStep('qr-generate');
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error: any) {
      console.error('❌ [QR-PAYMENT] QR 생성 실패:', error);
      setQrGenerationFailed(true); // 실패 상태 설정

      // 상세 에러 분석
      let errorMessage = '알 수 없는 오류가 발생했습니다.';
      let debugInfo = '';

      if (error?.response?.status === 500) {
        errorMessage = '서버 내부 오류 (500)';
        debugInfo = `응답: ${
          error?.response?.data ||
          error?.response?._response ||
          'No response data'
        }`;

        // "not found" 관련 에러 체크
        if (error?.response?._response?.includes('not found')) {
          errorMessage =
            '데이터를 찾을 수 없음 - itemId나 사용자 정보를 확인해주세요';
          debugInfo += `\n아이템 ID: ${rentalData.itemId}`;
        }
      } else if (error?.response?.status === 400) {
        errorMessage = '잘못된 요청 데이터';
        debugInfo = JSON.stringify(error?.response?.data, null, 2);
      } else if (error?.response?.status === 401) {
        errorMessage = '인증 오류 - 로그인을 다시 해주세요';
      } else if (error?.response?.status === 404) {
        errorMessage = 'API 엔드포인트를 찾을 수 없음';
      } else if (error?.message?.includes('Network Error')) {
        errorMessage = '네트워크 연결 오류';
      }

      console.error('🔍 [DEBUG] 에러 상세 정보:', {
        status: error?.response?.status,
        statusText: error?.response?.statusText,
        data: error?.response?.data,
        message: error?.message,
        itemId: rentalData.itemId,
      });

      Alert.alert(
        'QR 생성 실패',
        `${errorMessage}\n\n${debugInfo}\n\n다시 시도하시거나 이전 단계로 돌아가세요.`,
        [
          { text: '이전 단계', onPress: () => setStep('signature') },
          { text: '다시 시도', onPress: () => generateQR() },
        ]
      );
    } finally {
      setIsLoading(false);
    }
  };

  // 1단계: 전자서명 완료
  const handleSignature = async (signature: string) => {
    try {
      setSignatureSvg(signature);
      setShowSignature(false);

      // 반납 예정일이 선택되지 않았으면 알림
      if (!rentalData.returnDate) {
        Alert.alert('알림', '반납 예정일을 선택해주세요.');
        return;
      }

      // 대여료가 입력되지 않았으면 알림
      if (!rentalData.rentalFee) {
        Alert.alert('알림', '대여료를 입력해주세요.');
        return;
      }

      // 연체료가 입력되지 않았으면 알림
      if (!rentalData.lateFee) {
        Alert.alert('알림', '연체료를 입력해주세요.');
        return;
      }

      // 전자서명 키쌍 확인/생성
      const keysReady = await checkAndGenerateKeys();
      if (!keysReady) {
        return;
      }

      console.log(
        '✅ [QR-PAYMENT] 빌려주는 사람 서명 완료 - QR 생성 단계로 이동'
      );

      // QR 생성 단계로 이동 (generateQR에서 계약 초안 작성 + QR 발급 수행)
      setTimeout(() => {
        setStep('qr-generate');
      }, 100);
    } catch (error) {
      console.error('❌ [QR-PAYMENT] 서명 처리 실패:', error);
      Alert.alert(
        '서명 실패',
        '전자서명 처리 중 오류가 발생했습니다. 다시 시도해주세요.',
        [{ text: '확인' }]
      );
    }
  };

  // 완료
  const handleComplete = () => {
    // 메인 페이지(홈 탭)로 이동
    router.push('/(tabs)');
  };

  // QR 생성 단계 (바로 QR 표시)
  const renderQRGenerateStep = () => {
    return (
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.stepContainer}
      >
        <Text style={styles.stepTitle}>QR 코드 생성 완료</Text>
        <Text style={styles.stepSubtitle}>
          빌리는 사람이 이 QR 코드를 스캔하면 대여가 시작됩니다
        </Text>

        <View style={styles.qrContainer}>
          <View style={styles.qrCodeBox}>
            {qrGenerationFailed ? (
              <>
                <View style={styles.errorIcon}>
                  <Text style={styles.errorIconText}>❌</Text>
                </View>
                <Text style={styles.errorText}>QR 생성 실패</Text>
                <Text style={styles.errorSubText}>
                  다시 시도 버튼을 눌러주세요
                </Text>
              </>
            ) : qrToken ? (
              <>
                <QRCode
                  value={qrUrl}
                  size={200}
                  color={Colors.primary}
                  backgroundColor="white"
                  logoSize={30}
                  logoMargin={2}
                  logoBackgroundColor="transparent"
                />
              </>
            ) : (
              <>
                <QrCode size={120} color={Colors.primary} />
                <Text style={styles.loadingText}>QR 생성 중...</Text>
              </>
            )}
          </View>

          <View style={styles.timerContainer}>
            <Clock size={16} color={Colors.warning} />
            <Text style={styles.timerText}>
              유효시간: {Math.floor(tokenExpiry / 60)}분 {tokenExpiry % 60}초
            </Text>
          </View>
        </View>

        {qrGenerationFailed ? (
          <View style={styles.failureActions}>
            <Button
              title="다시 시도"
              onPress={() => generateQR()}
              variant="primary"
              size="large"
              fullWidth
              style={{ marginBottom: 12 }}
            />
            <Button
              title="이전 단계로"
              onPress={() => setStep('signature')}
              variant="secondary"
              size="large"
              fullWidth
            />
          </View>
        ) : null}

        <View style={styles.qrInstructions}>
          <Text style={styles.instructionsTitle}>📱 QR 코드 사용법</Text>
          <Text style={styles.instructionsText}>
            • 빌리는 사람이 이 QR 코드를 스캔하면 대여 계약이 시작됩니다{'\n'}•
            QR 코드는 3분간 유효합니다{'\n'}• 시간이 지나면 새로 생성해주세요
          </Text>
        </View>

        {!qrGenerationFailed && (
          <Button
            title="계약 완료"
            onPress={() => {
              setHasContractCompleted(true);
              hasContractCompletedRef.current = true;
              setStep('contract-complete');
            }}
            variant="primary"
            size="large"
            icon={Check}
            iconSize={20}
            fullWidth
            style={styles.completeButton}
          />
        )}
      </ScrollView>
    );
  };

  // QR 코드 표시 단계 (판매자)
  const renderQRDisplayStep = () => (
    <ScrollView
      style={styles.scrollContainer}
      contentContainerStyle={styles.stepContainer}
    >
      <Text style={styles.stepTitle}>QR 코드 생성 완료</Text>
      <Text style={styles.stepSubtitle}>
        빌리는 사람이 이 QR 코드를 스캔하면 대여가 시작됩니다
      </Text>

      <View style={styles.qrContainer}>
        <View style={styles.qrCodeBox}>
          {qrToken ? (
            <QRCode
              value={qrToken}
              size={200}
              color={Colors.primary}
              backgroundColor="white"
              logoSize={30}
              logoMargin={2}
              logoBackgroundColor="transparent"
            />
          ) : (
            <QrCode size={120} color={Colors.primary} />
          )}
          <Text style={styles.qrToken}>Token: {qrToken.slice(-8)}</Text>
        </View>

        <View style={styles.timerContainer}>
          <Clock size={16} color={Colors.warning} />
          <Text style={styles.timerText}>
            유효시간: {Math.floor(tokenExpiry / 60)}분 {tokenExpiry % 60}초
          </Text>
        </View>

        <View style={styles.rentalSummary}>
          <Text style={styles.summaryTitle}>설정된 대여 조건</Text>
          <Text style={styles.summaryItem}>
            • 반납일: {rentalData.returnDate}
          </Text>
        </View>
      </View>

      <View style={styles.buttonGroup}>
        <Button
          title="조건 수정"
          onPress={() => setStep('qr-generate')}
          variant="secondary"
          size="medium"
          style={styles.halfButton}
        />
      </View>

      <View style={styles.qrInstructions}>
        <Text style={styles.instructionsTitle}>📱 QR 코드 사용법</Text>
        <Text style={styles.instructionsText}>
          • 빌리는 사람이 이 QR 코드를 스캔하면 대여 계약이 시작됩니다{'\n'}• QR
          코드는 3분간 유효합니다{'\n'}• 시간이 지나면 새로 생성해주세요
        </Text>
      </View>

      <Button
        title="계약 완료"
        onPress={() => setStep('complete')}
        variant="primary"
        size="large"
        icon={Check}
        iconSize={20}
        fullWidth
        style={styles.completeButton}
      />
    </ScrollView>
  );

  // 전자서명 단계 (양쪽 모두)
  const renderSignatureStep = () => (
    <ScrollView style={styles.scrollContainer}>
      <View style={styles.contractSummary}>
        <Text style={styles.contractTitle}>📋 대여 계약서</Text>

        {/* 보안키 상태 표시 */}
        <View style={styles.keyStatusContainer}>
          <KeyGenerationStatus
            autoGenerate={true}
            showProgress={true}
            onStatusUpdate={(hasKeys) => setHasKeyPair(hasKeys)}
          />
        </View>

        {/* 보안키가 준비되지 않으면 로딩 표시 */}
        {!hasKeyPair ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>
              보안키 준비 중... 잠시만 기다려주세요.
            </Text>
          </View>
        ) : (
          <>
            {/* 아이템 정보 섹션 */}
            <View style={styles.itemInfoSection}>
              {loadingItemDetails ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color={Colors.primary} />
                  <Text style={styles.loadingText}>
                    아이템 정보를 불러오는 중...
                  </Text>
                </View>
              ) : (
                <View style={styles.itemCard}>
                  {imageLoading ? (
                    <View
                      style={[
                        styles.itemImageLarge,
                        styles.itemImagePlaceholder,
                      ]}
                    >
                      <ActivityIndicator color={Colors.primary} />
                    </View>
                  ) : itemImageUrl || rentalData.itemImage ? (
                    <Image
                      source={{
                        uri: itemImageUrl || rentalData.itemImage,
                      }}
                      style={styles.itemImageLarge}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.itemImageLarge,
                        styles.itemImagePlaceholder,
                      ]}
                    >
                      <Text style={styles.itemImagePlaceholderText}>📦</Text>
                    </View>
                  )}
                  <View style={styles.itemDetailsCard}>
                    <Text style={styles.itemTitleCard}>
                      {itemDetails?.name ||
                        itemDetails?.title ||
                        rentalData.itemTitle}
                    </Text>
                    <Text style={styles.itemOwner}>
                      빌려주는 사람:{' '}
                      {itemDetails?.ownerName ||
                        rentalData.ownerName ||
                        '로딩 중...'}
                    </Text>
                    {itemDetails && (
                      <>
                        <Text style={styles.itemPrice}>
                          일일 대여료:{' '}
                          {itemDetails.dailyRentAmount.toLocaleString()}원
                        </Text>
                        <Text style={styles.itemDescription}>
                          {itemDetails.description}
                        </Text>
                      </>
                    )}
                  </View>
                </View>
              )}
            </View>

            {/* 대여 조건 및 반납일 섹션 */}
            <View style={styles.rentalConditionsSection}>
              {loadingItemDetails ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator color={Colors.primary} />
                  <Text style={styles.loadingText}>
                    아이템 정보 불러오는 중...
                  </Text>
                </View>
              ) : (
                <>
                  {/* 반납 예정일 */}
                  <View style={styles.conditionItem}>
                    <Text style={styles.conditionLabel}>반납 예정일</Text>
                    <TouchableOpacity
                      style={styles.dateSelectButton}
                      onPress={() => setShowDatePicker(true)}
                    >
                      <Text style={styles.dateSelectText}>
                        {rentalData.returnDate
                          ? formatDate(selectedDate)
                          : '날짜 선택'}
                      </Text>
                      <Calendar size={16} color={Colors.primary} />
                    </TouchableOpacity>
                  </View>

                  {/* 대여료 */}
                  <View style={styles.conditionItem}>
                    <Text style={styles.conditionLabel}>
                      {rentalData.returnDate ? '총 대여료' : '일일 대여료'}
                    </Text>
                    <View style={styles.priceContainer}>
                      {rentalData.returnDate ? (
                        <>
                          <Text style={styles.conditionValue}>
                            {calculateTotalRentalFee()?.toLocaleString()}원
                          </Text>
                          <Text style={styles.dailyPriceSmall}>
                            {itemDetails?.dailyRentAmount?.toLocaleString() ||
                              rentalData.rentalFee ||
                              '0'}
                            원/일 × {calculateRentalDays()}일
                          </Text>
                        </>
                      ) : (
                        <Text style={styles.conditionValue}>
                          {itemDetails?.dailyRentAmount?.toLocaleString() ||
                            rentalData.rentalFee ||
                            '0'}
                          원/일
                        </Text>
                      )}
                    </View>
                  </View>

                  {/* 총 대여료 (별도 표시) */}
                  {!rentalData.returnDate && (
                    <View style={styles.conditionItem}>
                      <Text style={styles.conditionLabel}>총 대여료</Text>
                      <View style={styles.priceContainer}>
                        <Text
                          style={[
                            styles.conditionValue,
                            styles.placeholderText,
                          ]}
                        >
                          날짜 입력해주세요
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* 연체료 */}
                  <View style={styles.conditionItem}>
                    <Text style={styles.conditionLabel}>연체료</Text>
                    <Text style={styles.conditionValue}>
                      {itemDetails?.lateFeeAmt?.toLocaleString() ||
                        rentalData.lateFee ||
                        '0'}
                      원/일
                    </Text>
                  </View>

                  {/* 파손 보상금 */}
                  <View style={styles.conditionItem}>
                    <Text style={styles.conditionLabel}>파손 보상금</Text>
                    <Text style={styles.conditionValue}>
                      {itemDetails?.damageCompAmount?.toLocaleString() ||
                        '300,000'}
                      원
                    </Text>
                  </View>
                </>
              )}
            </View>

            <View style={styles.agreementBox}>
              <Text style={styles.agreementTitle}>📌 대여 약관 및 조건</Text>
              <Text style={styles.agreementText}>
                1. 대여료 및 결제{'\n'}• 대여료는 안전거래 시스템을 통해
                홀딩됩니다
                {'\n'}• 반납 완료 확인 후 빌려주는 사람에게 자동 정산됩니다
                {'\n'}• 추가 비용 발생 시 별도 정산이 진행됩니다{'\n\n'}
                2. 반납 및 연체{'\n'}• 약속된 반납일까지 반드시 반납해야 합니다
                {'\n'}• 반납 지연 시 일일{' '}
                {itemDetails?.lateFeeAmt?.toLocaleString() || '2,000'}원
                연체료가 자동 부과됩니다{'\n'}• 3일 이상 연체 시 분실로 간주될
                수 있습니다
                {'\n\n'}
                3. 손상 및 분실{'\n'}• 정상적인 사용으로 인한 마모는 인정됩니다
                {'\n'}• 고의적 손상이나 분실 시 최대{' '}
                {itemDetails?.damageCompAmount?.toLocaleString() || '300,000'}원
                보상합니다{'\n'}• 수리 가능한 손상은 수리비만 청구됩니다{'\n\n'}
                4. 기타 사항{'\n'}• 본 계약은 전자서명으로 법적 효력을 갖습니다
                {'\n'}• 분쟁 발생 시 플랫폼 중재를 통해 해결합니다{'\n'}• 약관
                위반 시 향후 서비스 이용이 제한될 수 있습니다
              </Text>
            </View>

            {/* 전자서명 섹션 - 스크롤 맨 아래로 이동 */}
            <View style={styles.signatureSection}>
              <Text style={styles.signatureSectionTitle}>전자서명</Text>
              <Text style={styles.signatureSectionSubtitle}>
                위 약관에 동의하며 아래에 서명해주세요
              </Text>

              <Button
                title="서명하기"
                onPress={() => setShowSignature(true)}
                variant="secondary"
                size="medium"
                icon={FileText}
                iconSize={20}
                fullWidth
              />

              {signatureSvg ? (
                <View style={styles.signaturePreview}>
                  <Text style={styles.signaturePreviewText}>✓ 서명 완료</Text>
                </View>
              ) : null}
            </View>
          </>
        )}
      </View>

      <Modal visible={showSignature} animationType="slide">
        <SafeAreaView style={styles.signatureModal} edges={['top', 'bottom']}>
          <View style={styles.signatureHeader}>
            <TouchableOpacity
              onPress={() => setShowSignature(false)}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelButtonText}>취소</Text>
            </TouchableOpacity>
            <Text style={styles.signatureTitle}>전자서명</Text>
            <TouchableOpacity
              onPress={() => signatureRef.current?.clearSignature()}
              style={styles.clearButton}
            >
              <Text style={styles.clearButtonText}>지우기</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.signatureContainer}>
            <Text style={styles.signatureInstruction}>
              아래 영역에 서명해주세요
            </Text>
            <SignatureCapture
              ref={signatureRef}
              style={styles.signatureCanvas}
              onOK={handleSignature}
              onEmpty={() => Alert.alert('알림', '서명을 해주세요.')}
              descriptionText=""
              clearText="지우기"
              confirmText="완료"
              webStyle={`
                .m-signature-pad {
                  box-shadow: none;
                  border: 2px dashed #E5E7EB;
                  border-radius: 8px;
                }
                .m-signature-pad--body {
                  border: none;
                }
                .m-signature-pad--footer {
                  display: none;
                }
              `}
            />
          </View>

          <View style={styles.signatureButtonContainer}>
            <Button
              title="서명 완료"
              onPress={() => {
                setShowSignature(false);
                setTimeout(() => {
                  setStep('qr-generate');
                }, 100);
              }}
              variant="primary"
              size="medium"
              fullWidth
            />
          </View>
        </SafeAreaView>
      </Modal>

      {/* 날짜 선택기 모달 */}
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateChange}
          minimumDate={new Date(Date.now() + 24 * 60 * 60 * 1000)} // 다음날부터 선택 가능
          maximumDate={new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)} // 30일 후까지
        />
      )}
    </ScrollView>
  );

  // 계약완료 단계
  const renderContractCompleteStep = () => (
    <ScrollView
      style={styles.scrollContainer}
      contentContainerStyle={styles.stepContainer}
    >
      <View style={styles.successContainer}>
        <View style={styles.successIcon}>
          <Check size={40} color="white" />
        </View>
        <Text style={styles.successTitle}>대여 계약 체결 완료!</Text>
      </View>

      <View style={styles.completeSummary}>
        <Text style={styles.summaryTitle}>✅ 체결된 계약 정보</Text>
        <View style={styles.summaryDetails}>
          <Text style={styles.summaryItem}>물건: {rentalData.itemTitle}</Text>
          <Text style={styles.summaryItem}>
            빌려주는 사람:{' '}
            {itemDetails?.ownerName || rentalData.ownerName || '로딩 중...'}
          </Text>
          <Text style={styles.summaryItem}>
            반납 예정일:{' '}
            {rentalData.returnDate
              ? formatDate(new Date(rentalData.returnDate))
              : '미선택'}
          </Text>
          <Text style={styles.summaryItem}>
            일일 대여료: {rentalData.rentalFee || '미설정'}
          </Text>
          <Text style={styles.summaryItem}>
            연체료: {rentalData.lateFee || '미설정'}
          </Text>
          {itemDetails?.damageCompAmount && (
            <Text style={styles.summaryItem}>
              파손 보상금: {itemDetails.damageCompAmount.toLocaleString()}원
            </Text>
          )}
        </View>

        <View style={styles.paymentInfo}>
          <Text style={styles.paymentTitle}>💳 안전거래 홀딩</Text>
          <Text style={styles.paymentText}>
            • 대여료가 안전거래로 홀딩되었습니다{'\n'}• 반납 완료 시 자동
            정산됩니다{'\n'}• 연체료는 반납 시 추가 정산됩니다
          </Text>
        </View>
      </View>

      <Button
        title="닫기"
        onPress={handleComplete}
        variant="primary"
        size="large"
        fullWidth
      />
    </ScrollView>
  );

  // 최종 완료 단계 (기존)
  const renderCompleteStep = () => (
    <ScrollView
      style={styles.scrollContainer}
      contentContainerStyle={styles.stepContainer}
    >
      <View style={styles.successContainer}>
        <View style={styles.successIcon}>
          <Check size={40} color="white" />
        </View>
        <Text style={styles.successTitle}>대여 계약 완료!</Text>
        <Text style={styles.successSubtitle}>
          전자서명과 QR 코드 생성이 완료되어 대여 계약이 성공적으로
          체결되었습니다
        </Text>
      </View>

      <View style={styles.completeSummary}>
        <Text style={styles.summaryTitle}>✅ 계약 정보</Text>
        <View style={styles.summaryDetails}>
          <Text style={styles.summaryItem}>물건: {rentalData.itemTitle}</Text>
          <Text style={styles.summaryItem}>
            반납일: {rentalData.returnDate}
          </Text>
          <Text style={styles.summaryItem}>총 대여료: 15,000원/일</Text>
        </View>

        <View style={styles.paymentInfo}>
          <Text style={styles.paymentTitle}>💳 안전거래 홀딩</Text>
          <Text style={styles.paymentText}>
            • 대여료가 안전거래로 홀딩되었습니다
          </Text>
          <Text style={styles.paymentText}>• 반납 완료 시 자동 정산됩니다</Text>
          <Text style={styles.paymentText}>
            • 연체료는 반납 시 추가 정산됩니다
          </Text>
        </View>
      </View>

      <Button
        title="닫기"
        onPress={handleComplete}
        variant="primary"
        size="large"
        fullWidth
      />
    </ScrollView>
  );

  const getCurrentStepContent = () => {
    switch (step) {
      case 'signature':
        return renderSignatureStep();
      case 'qr-generate':
        return renderQRGenerateStep();
      case 'qr-display':
        return renderQRDisplayStep();
      case 'contract-complete':
        return renderContractCompleteStep();
      case 'complete':
        return renderCompleteStep();
      default:
        return renderSignatureStep();
    }
  };

  const getStepIndex = () => {
    const steps = ['signature', 'qr-generate', 'contract-complete'];
    return steps.indexOf(step);
  };

  const stepNames = ['전자서명', 'QR표시', '계약완료'];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header title="QR 대여 계약" showBack />

      <Stepper steps={stepNames} currentStep={getStepIndex()} />

      {getCurrentStepContent()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContainer: {
    flex: 1,
  },
  stepContainer: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 32,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
  },
  infoCard: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  ownerInfo: {
    fontSize: 14,
    color: '#6B7280',
  },
  form: {
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 20,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    backgroundColor: '#FFFFFF',
  },
  dateInputText: {
    fontSize: 16,
    color: '#111827',
    marginLeft: 8,
    flex: 1,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  qrContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrCodeBox: {
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 16,
  },
  qrToken: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 12,
    fontFamily: 'monospace',
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 24,
  },
  timerText: {
    fontSize: 12,
    color: '#92400E',
    marginLeft: 4,
    fontWeight: '500',
  },
  rentalSummary: {
    backgroundColor: Colors.primaryLight,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    width: '100%',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primaryDark,
    marginBottom: 12,
  },
  summaryItem: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 4,
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: 12,
  },
  halfButton: {
    flex: 1,
  },
  qrInstructions: {
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  instructionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0369A1',
    marginBottom: 8,
  },
  instructionsText: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
  },
  completeButton: {
    marginTop: 16,
  },
  contractSummary: {
    backgroundColor: '#F9FAFB',
    padding: 20,
    borderRadius: 12,
  },
  contractTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 20,
  },
  dateSelectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0369A1',
    marginBottom: 8,
  },
  contractDetails: {
    gap: 12,
    marginBottom: 20,
  },
  contractItem: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  agreementBox: {
    backgroundColor: Colors.primaryLight,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  agreementTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primaryDark,
    marginBottom: 8,
  },
  agreementText: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
  },
  signatureSection: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    marginTop: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  signatureSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  signatureSectionSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  signaturePreview: {
    backgroundColor: '#F0FDF4',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginTop: 12,
    alignItems: 'center',
  },
  signaturePreviewText: {
    fontSize: 14,
    color: '#15803D',
    fontWeight: '500',
  },
  keyStatusContainer: {
    marginBottom: 16,
  },
  signatureModal: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  signatureHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  cancelButton: {
    padding: 8,
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#6B7280',
  },
  signatureTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  clearButton: {
    padding: 8,
  },
  clearButtonText: {
    fontSize: 16,
    color: '#EF4444',
  },
  signatureContainer: {
    flex: 1,
    margin: 16,
  },
  signatureInstruction: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  signatureCanvas: {
    flex: 1,
  },
  confirmSignatureButton: {
    margin: 16,
  },
  signatureButtonContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
  completeSummary: {
    backgroundColor: '#F9FAFB',
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
  },
  summaryDetails: {
    gap: 8,
    marginBottom: 16,
  },
  paymentInfo: {
    backgroundColor: Colors.primaryLight,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  paymentTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primaryDark,
    marginBottom: 4,
  },
  paymentText: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  loadingContainer: {
    marginTop: 20,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  // 새로 추가된 스타일들
  itemInfoSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    alignItems: 'flex-start',
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  itemImageLarge: {
    width: 120,
    height: 120,
    borderRadius: 12,
    marginRight: 12,
    backgroundColor: '#F3F4F6',
  },
  itemImagePlaceholder: {
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemImagePlaceholderText: {
    fontSize: 24,
    color: '#9CA3AF',
  },
  itemDetailsCard: {
    flex: 1,
  },
  itemTitleCard: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  itemOwner: {
    fontSize: 14,
    color: '#6B7280',
  },
  itemPrice: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  itemDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    lineHeight: 16,
  },
  rentalConditionsSection: {
    marginBottom: 20,
  },
  conditionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 6,
  },
  conditionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  conditionValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#059669',
  },
  dailyPriceSmall: {
    fontSize: 12,
    fontWeight: '400',
    color: '#6B7280',
    marginTop: 2,
  },
  dateSelectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  dateSelectText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginRight: 6,
  },
  totalPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#DC2626',
    marginTop: 2,
  },
  contractSummarySection: {
    marginBottom: 20,
  },
  failureActions: {
    marginTop: 24,
  },
  errorIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  errorIconText: {
    fontSize: 32,
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#DC2626',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorSubText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  placeholderText: {
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  qrInfo: {
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    marginTop: 16,
  },
  qrInfoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0369A1',
    marginBottom: 8,
  },
  qrInfoText: {
    fontSize: 12,
    color: '#0284C7',
    lineHeight: 18,
    marginBottom: 4,
  },
});
