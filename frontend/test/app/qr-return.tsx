import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import QRCode from 'react-native-qrcode-svg';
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
import Colors from '@/constants/Theme';
import Header from '@/components/Header';
import Stepper from '@/components/Stepper';
import Input from '@/components/Input';
import AppText from '@/components/AppText';
import {
  generateKeyPair,
  storePrivateKey,
  storeKeyId,
  getKeyId,
  getPrivateKey,
  signWithPrivateKey,
  canonicalizeJson,
  sha256Hash,
} from '@/utils/crypto';
import { getContractJSON, submitSignature, issueReturnQR } from '@/api/rental';
import { registerPublicKey } from '@/api/signature';
import { uploadImageToS3, svgToPngBlob } from '@/api/utils';

const Text = AppText;

interface ReturnQRData {
  itemId: string;
  itemTitle: string;
  itemImage: string;
  ownerName: string;
  rentalFee: string;
  returnDate: string;
  lateFee: string;
  renterName: string;
}

export default function QRReturnScreen() {
  const params = useLocalSearchParams();
  const { postId, itemTitle, itemImage, ownerName, chatRoomId } = params;
  const router = useRouter();

  // 판매자인지 구매자인지 구분 (실제로는 사용자 정보로 판단)
  const [userRole, setUserRole] = useState<'seller' | 'buyer'>('buyer');
  const [step, setStep] = useState<
    'qr-generate' | 'qr-display' | 'qr-scan' | 'signature' | 'complete'
  >('qr-generate');
  const [showSignature, setShowSignature] = useState(false);
  const [signatureSvg, setSignatureSvg] = useState<string>('');
  const [qrToken, setQrToken] = useState<string>('');
  const [tokenExpiry, setTokenExpiry] = useState<number>(0);
  const [isGeneratingKeys, setIsGeneratingKeys] = useState(false);
  const [hasKeyPair, setHasKeyPair] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [rentalId, setRentalId] = useState<string>('');
  const [contractData, setContractData] = useState<any>(null);
  const [signUploadUrl, setSignUploadUrl] = useState<string>('');
  const [signUploadKey, setSignUploadKey] = useState<string>('');
  const [returnData, setReturnData] = useState<ReturnQRData>({
    itemId: (postId as string) || '1',
    itemTitle: (itemTitle as string) || '전동드릴 대여 (보쉬 18V)',
    itemImage: (itemImage as string) || '',
    ownerName: (ownerName as string) || '영희님',
    rentalFee: '',
    returnDate: '',
    lateFee: '',
    renterName: '',
  });

  // 날짜 선택 관련 상태
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const signatureRef = useRef<any>(null);

  // 날짜 포맷팅 함수
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  // 날짜 선택 핸들러
  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setSelectedDate(selectedDate);
      setReturnData((prev) => ({
        ...prev,
        returnDate: selectedDate.toISOString().split('T')[0],
      }));
    }
  };

  // 1단계: QR 생성 조건 입력 (구매자)
  const handleGenerateQR = async () => {
    if (!returnData.returnDate) {
      Alert.alert('알림', '실제 반납일을 입력해주세요.');
      return;
    }

    try {
      setIsLoading(true);
      console.log('🔄 [QR-RETURN] 반납용 QR 생성 시작');

      // 실제 반납용 QR 생성 API 호출
      const response = await issueReturnQR({
        itemId: parseInt(returnData.itemId),
      });

      console.log('✅ [QR-RETURN] 반납용 QR 생성 성공:', response);

      const { qrUrl, expiresAt } = response.data;

      // qrUrl에서 토큰 추출 (daeyo://qr?token=...)
      const tokenMatch = qrUrl.match(/token=([^&]+)/);
      const token = tokenMatch ? tokenMatch[1] : qrUrl;

      setQrToken(token);

      // 만료 시간 계산
      const expiryTime = new Date(expiresAt).getTime();
      const currentTime = Date.now();
      const remainingSeconds = Math.max(
        0,
        Math.floor((expiryTime - currentTime) / 1000)
      );
      setTokenExpiry(remainingSeconds);

      // 타이머 시작
      const timer = setInterval(() => {
        setTokenExpiry((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            Alert.alert(
              'QR 만료',
              'QR 코드가 만료되었습니다. 새로 생성해주세요.'
            );
            setStep('qr-generate');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      setStep('qr-display');
    } catch (error) {
      console.error('❌ [QR-RETURN] 반납용 QR 생성 실패:', error);
      Alert.alert(
        'QR 생성 실패',
        '반납용 QR 코드 생성 중 오류가 발생했습니다. 다시 시도해주세요.',
        [{ text: '확인' }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  // 2단계: QR 스캔 (판매자)
  const handleQRScan = () => {
    // QR 스캔 시뮬레이션 실행
    setUserRole('seller');
    handleQRScanSimulation();
  };

  // 전자서명 키쌍 확인 (홈페이지에서 생성된 키 사용)
  const checkAndGenerateKeys = async () => {
    try {
      console.log('🔐 [QR-RETURN] 키쌍 확인 시작');
      const keyId = await getKeyId();
      const privateKey = await getPrivateKey();

      if (keyId && privateKey) {
        console.log('✅ [QR-RETURN] 기존 키쌍 발견');
        setHasKeyPair(true);
        return true;
      }

      console.log('❌ [QR-RETURN] 키쌍이 없음 - 홈페이지에서 생성 필요');
      Alert.alert(
        '전자서명 키 없음',
        '전자서명 키가 아직 생성되지 않았습니다. 홈페이지로 이동하여 잠시 기다려주세요.',
        [{ text: '확인', onPress: () => router.push('/(tabs)') }]
      );
      return false;
    } catch (error) {
      console.error('❌ [QR-RETURN] 키쌍 확인 실패:', error);
      Alert.alert(
        '전자서명 키 확인 실패',
        '전자서명 키 확인 중 오류가 발생했습니다.',
        [{ text: '확인' }]
      );
      return false;
    }
  };

  // 반납 QR 스캔 시뮬레이션 (판매자)
  const handleQRScanSimulation = async () => {
    try {
      setIsLoading(true);
      console.log('📱 [QR-RETURN] QR 스캔 시뮬레이션 시작');

      // 실제로는 반납 관련 API 호출이 필요하지만,
      // 현재는 기존 렌탈 ID를 사용
      const mockRentalId = '1'; // 실제로는 QR에서 추출
      setRentalId(mockRentalId);

      // 계약 JSON 조회
      const contractResponse = await getContractJSON(mockRentalId);
      console.log('📋 [QR-RETURN] 계약 JSON 조회 완료:', contractResponse);
      setContractData(contractResponse.data);

      // 서명 단계로 이동
      setStep('signature');
    } catch (error) {
      console.error('❌ [QR-RETURN] QR 스캔 실패:', error);
      Alert.alert(
        'QR 스캔 실패',
        'QR 코드 스캔 중 오류가 발생했습니다. 다시 시도해주세요.',
        [{ text: '확인' }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  // 반납 계약서 서명 생성 및 제출
  const generateReturnSignature = async () => {
    try {
      console.log('📝 [QR-RETURN] 반납 계약서 서명 생성 시작');

      if (!contractData || !rentalId) {
        throw new Error('계약 데이터 또는 렌탈 ID가 없습니다.');
      }

      const { canonicalJson, payloadHashSha256 } = contractData;
      console.log('📋 [QR-RETURN] 계약 데이터:', canonicalJson);
      console.log('🔐 [QR-RETURN] 페이로드 해시:', payloadHashSha256);

      // 개인키로 서명
      const privateKey = await getPrivateKey();
      const keyId = await getKeyId();

      if (!privateKey || !keyId) {
        throw new Error('키 정보를 찾을 수 없습니다.');
      }

      const signature = await signWithPrivateKey(privateKey, payloadHashSha256);
      console.log('✅ [QR-RETURN] 전자서명 생성 완료');

      // 서명 이미지 업로드
      let uploadedImageKey = signUploadKey;
      if (signatureSvg && signUploadUrl) {
        try {
          // SVG를 PNG Blob으로 변환
          const pngBlob = await svgToPngBlob(signatureSvg);
          await uploadImageToS3(signUploadUrl, pngBlob);
          console.log('✅ [QR-RETURN] 서명 이미지 업로드 완료');
        } catch (uploadError) {
          console.warn('⚠️ [QR-RETURN] 이미지 업로드 실패:', uploadError);
          uploadedImageKey = ''; // 이미지 없이 진행
        }
      }

      // 서명 제출
      const submitData = {
        kid: keyId,
        payloadHash: payloadHashSha256,
        userSigB64u: signature,
        imageKey: uploadedImageKey,
      };

      console.log('📤 [QR-RETURN] 서명 제출:', submitData);
      const submitResponse = await submitSignature(rentalId, submitData);
      console.log('✅ [QR-RETURN] 서명 제출 완료:', submitResponse);

      return {
        keyId,
        payloadHash: payloadHashSha256,
        signature,
        response: submitResponse,
      };
    } catch (error) {
      console.error('❌ [QR-RETURN] 반납 계약서 서명 생성 실패:', error);
      throw error;
    }
  };

  // 3단계: 전자서명 완료
  const handleSignature = async (signature: string) => {
    try {
      setSignatureSvg(signature);
      setShowSignature(false);

      // 전자서명 키쌍 확인/생성
      const keysReady = await checkAndGenerateKeys();
      if (!keysReady) {
        return;
      }

      // 반납 계약서 전자서명 생성
      const signatureData = await generateReturnSignature();
      console.log('✅ [QR-RETURN] 전자서명 완료:', signatureData);

      // 바로 완료 페이지로 이동
      setTimeout(() => {
        setStep('complete');
      }, 100);
    } catch (error) {
      console.error('❌ [QR-RETURN] 서명 처리 실패:', error);
      Alert.alert(
        '서명 실패',
        '전자서명 처리 중 오류가 발생했습니다. 다시 시도해주세요.',
        [{ text: '확인' }]
      );
    }
  };

  // 완료
  const handleComplete = () => {
    // 채팅방으로 돌아가기 (반납 완료 상태 업데이트를 위해)
    if (chatRoomId) {
      router.push({
        pathname: '/chat-room/[id]',
        params: {
          id: Array.isArray(chatRoomId) ? chatRoomId[0] : chatRoomId,
          rentalStatus: 'returned', // 반납 완료 상태로 전달
        },
      });
    } else {
      // 채팅방 ID가 없으면 메인 페이지로 이동
      router.push('/(tabs)');
    }
  };

  // QR 생성 조건 입력 단계 (구매자)
  const renderQRGenerateStep = () => (
    <ScrollView
      style={styles.scrollContainer}
      contentContainerStyle={styles.stepContainer}
    >
      <Text style={styles.stepTitle}>반납 정보 입력</Text>
      <Text style={styles.stepSubtitle}>
        QR 코드 생성을 위한 반납 정보를 입력하세요
      </Text>

      <View style={styles.infoCard}>
        <Text style={styles.itemTitle}>{returnData.itemTitle}</Text>
        <Text style={styles.ownerInfo}>대여자: {returnData.ownerName}</Text>
      </View>

      <View style={styles.rentalConditionsSection}>
        {/* 반납일 선택 */}
        <View style={styles.conditionItem}>
          <Text style={styles.conditionLabel}>실제 반납일</Text>
          <TouchableOpacity
            style={styles.dateSelectButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={styles.dateSelectText}>
              {returnData.returnDate ? formatDate(selectedDate) : '날짜 선택'}
            </Text>
            <Calendar size={16} color={Colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.primaryButton, isLoading && styles.disabledButton]}
        onPress={handleGenerateQR}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color="white" />
        ) : (
          <QrCode size={20} color="white" />
        )}
        <Text style={styles.primaryButtonText}>
          {isLoading ? 'QR 생성 중...' : '반납 QR 코드 생성'}
        </Text>
      </TouchableOpacity>

      {/* 날짜 선택 모달 */}
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display="default"
          onChange={handleDateChange}
          minimumDate={new Date()}
        />
      )}
    </ScrollView>
  );

  // QR 코드 표시 단계 (구매자)
  const renderQRDisplayStep = () => (
    <ScrollView
      style={styles.scrollContainer}
      contentContainerStyle={styles.stepContainer}
    >
      <Text style={styles.stepTitle}>반납 QR 코드 생성 완료</Text>
      <Text style={styles.stepSubtitle}>
        대여자가 이 QR 코드를 스캔하면 반납이 완료됩니다
      </Text>

      <View style={styles.qrContainer}>
        <View style={styles.qrCodeBox}>
          {qrToken ? (
            <QRCode
              value={qrToken}
              size={120}
              color="#EF4444"
              backgroundColor="white"
            />
          ) : (
            <ActivityIndicator size="large" color="#EF4444" />
          )}
        </View>

        <View style={styles.timerContainer}>
          <Clock size={16} color={Colors.warning} />
          <Text style={styles.timerText}>
            유효시간: {Math.floor(tokenExpiry / 60)}분 {tokenExpiry % 60}초
          </Text>
        </View>

        <View style={styles.returnSummary}>
          <Text style={styles.summaryTitle}>반납 정보</Text>
          <Text style={styles.summaryItem}>
            • 반납일: {returnData.returnDate}
          </Text>
          <Text style={styles.summaryItem}>• 물품: {returnData.itemTitle}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={() => setStep('complete')}
      >
        <Text style={styles.primaryButtonText}>완료</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  // 전자서명 단계 (양쪽 모두)
  const renderSignatureStep = () => (
    <View style={styles.signatureStepContainer}>
      <Text style={styles.stepTitle}>반납 확인서</Text>
      <Text style={styles.stepSubtitle}>반납 확인서에 서명해주세요</Text>

      <ScrollView style={styles.contractScrollView}>
        <View style={styles.contractSummary}>
          <Text style={styles.contractTitle}>📋 반납 확인서</Text>
          <View style={styles.contractDetails}>
            <Text style={styles.contractItem}>
              • 반납 물품: {returnData.itemTitle}
            </Text>
            <Text style={styles.contractItem}>
              • 대여자: {returnData.ownerName}
            </Text>
            <Text style={styles.contractItem}>
              • 반납일: {returnData.returnDate}
            </Text>
            <Text style={styles.contractItem}>• 대여료: 8,000원/일</Text>
          </View>

          <View style={styles.agreementBox}>
            <Text style={styles.agreementTitle}>📌 반납 확인 사항</Text>
            <Text style={styles.agreementText}>
              1. 물품 상태 확인{'\n'}• 대여 시와 동일한 상태로 반납되었습니다
              {'\n'}• 정상적인 사용 흔적은 인정됩니다{'\n'}• 추가 손상이나
              분실은 없습니다{'\n\n'}
              2. 대여료 정산{'\n'}• 홀딩된 대여료가 대여자에게 지급됩니다{'\n'}•
              연체료가 있는 경우 추가 정산됩니다{'\n'}• 손상이 있는 경우
              수리비가 차감됩니다{'\n\n'}
              3. 반납 완료{'\n'}• 본 서명으로 반납이 완료됩니다{'\n'}• 이후
              분쟁은 플랫폼 중재를 통해 해결됩니다{'\n'}• 양측 모두 거래 후기를
              남길 수 있습니다
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={styles.signatureSection}>
        <Text style={styles.signatureSectionTitle}>전자서명</Text>
        <Text style={styles.signatureSectionSubtitle}>
          반납 확인에 동의하며 아래에 서명해주세요
        </Text>

        <TouchableOpacity
          style={styles.signatureButton}
          onPress={() => setShowSignature(true)}
        >
          <FileText size={20} color={Colors.primary} />
          <Text style={styles.signatureButtonText}>서명하기</Text>
        </TouchableOpacity>

        {signatureSvg ? (
          <View style={styles.signaturePreview}>
            <Text style={styles.signaturePreviewText}>✓ 서명 완료</Text>
          </View>
        ) : null}
      </View>

      {signatureSvg && (
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => setStep('complete')}
        >
          <Text style={styles.primaryButtonText}>반납 완료</Text>
        </TouchableOpacity>
      )}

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

            {/* 전자서명 상태 표시 */}
            {isGeneratingKeys && (
              <View style={styles.keyStatusBox}>
                <Text style={styles.keyStatusText}>
                  🔐 전자서명 키 생성 중...
                </Text>
              </View>
            )}

            {hasKeyPair && !isGeneratingKeys && (
              <View style={styles.keyStatusBox}>
                <Text style={styles.keyStatusText}>✅ 전자서명 준비 완료</Text>
              </View>
            )}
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
            <TouchableOpacity
              style={styles.confirmSignatureButton}
              onPress={() => {
                setShowSignature(false);
                setTimeout(() => {
                  setStep('complete');
                }, 100);
              }}
            >
              <Text style={styles.confirmSignatureButtonText}>서명 완료</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );

  // 완료 단계
  const renderCompleteStep = () => (
    <ScrollView
      style={styles.scrollContainer}
      contentContainerStyle={styles.stepContainer}
    >
      <View style={styles.successContainer}>
        <View style={styles.successIcon}>
          <Check size={40} color="white" />
        </View>
        <Text style={styles.successTitle}>반납 완료!</Text>
        <Text style={styles.successSubtitle}>
          전자서명이 완료되어 반납이 성공적으로 처리되었습니다
        </Text>
      </View>

      <View style={styles.completeSummary}>
        <Text style={styles.summaryTitle}>✅ 반납 정보</Text>
        <View style={styles.summaryDetails}>
          <Text style={styles.summaryItem}>물건: {returnData.itemTitle}</Text>
          <Text style={styles.summaryItem}>
            반납일: {returnData.returnDate}
          </Text>
          <Text style={styles.summaryItem}>대여료: 8,000원/일</Text>
        </View>

        <View style={styles.paymentInfo}>
          <Text style={styles.paymentTitle}>💳 대여료 정산 완료</Text>
          <Text style={styles.paymentText}>
            • 홀딩된 대여료가 대여자에게 지급되었습니다
          </Text>
          <Text style={styles.paymentText}>
            • 거래가 성공적으로 완료되었습니다
          </Text>
          <Text style={styles.paymentText}>
            • 후기를 남겨 다른 사용자들에게 도움을 주세요
          </Text>
        </View>
      </View>

      <TouchableOpacity style={styles.primaryButton} onPress={handleComplete}>
        <Text style={styles.primaryButtonText}>닫기</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const getCurrentStepContent = () => {
    switch (step) {
      case 'qr-generate':
        return renderQRGenerateStep();
      case 'qr-display':
        return renderQRDisplayStep();
      case 'signature':
        return renderSignatureStep();
      case 'complete':
        return renderCompleteStep();
      default:
        return renderQRGenerateStep();
    }
  };

  const getStepIndex = () => {
    const steps = ['qr-generate', 'qr-display', 'complete'];
    return steps.indexOf(step);
  };

  const stepNames = ['반납정보', 'QR생성', '완료'];

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header title="QR 반납 처리" showBack />

      <Stepper
        steps={stepNames}
        currentStep={getStepIndex()}
        activeColor="#EF4444"
      />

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
    marginLeft: 6,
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
  returnSummary: {
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
    width: '100%',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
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
  secondaryButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#6B7280',
    fontSize: 16,
    fontWeight: '600',
  },
  signatureStepContainer: {
    flex: 1,
    padding: 16,
  },
  contractScrollView: {
    flex: 1,
    marginBottom: 16,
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
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  agreementTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#DC2626',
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
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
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
  signatureButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primaryLight,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    cursor: 'pointer',
  },
  signatureButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.primaryDark,
    marginLeft: 8,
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
    backgroundColor: '#EF4444',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmSignatureButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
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
    backgroundColor: '#F0FDF4',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  paymentTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#15803D',
    marginBottom: 4,
  },
  paymentText: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  primaryButton: {
    flexDirection: 'row',
    backgroundColor: '#EF4444',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledButton: {
    backgroundColor: '#9CA3AF',
    opacity: 0.6,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  keyStatusBox: {
    backgroundColor: '#F0F9FF',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0EA5E9',
    marginBottom: 16,
  },
  keyStatusText: {
    fontSize: 14,
    color: '#0369A1',
    textAlign: 'center',
    fontWeight: '500',
  },
  // 대여 조건 섹션 스타일
  rentalConditionsSection: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  conditionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8,
  },
  conditionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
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
  signatureButtonContainer: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
});
