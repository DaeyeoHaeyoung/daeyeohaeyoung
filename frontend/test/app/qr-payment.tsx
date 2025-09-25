import React, { useState, useRef } from 'react';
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
import { useUser } from '@/stores/userStore';

const Text = AppText;

interface RentalQRData {
  itemId: string;
  itemTitle: string;
  itemImage: string;
  ownerName: string;
  rentalFee: string;
  returnDate: string;
  lateFee: string;
  renterName: string;
}

export default function QRPaymentScreen() {
  const params = useLocalSearchParams();
  const { postId, itemTitle, itemImage, ownerName, chatRoomId } = params;
  const router = useRouter();
  const { currentUser } = useUser();

  // 판매자인지 구매자인지 구분 (실제로는 사용자 정보로 판단)
  const [userRole, setUserRole] = useState<'seller' | 'buyer'>('seller');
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
  const [rentalId, setRentalId] = useState<string>('');
  const [rentalData, setRentalData] = useState<RentalQRData>({
    itemId: (postId as string) || '1',
    itemTitle: (itemTitle as string) || '캠핑 텐트 대여 (4인용)',
    itemImage: (itemImage as string) || '',
    ownerName: (ownerName as string) || '김철수',
    rentalFee: '',
    returnDate: '',
    lateFee: '',
    renterName: '',
  });

  const signatureRef = useRef<any>(null);

  // QR 자동 생성 useEffect (컴포넌트 최상위 레벨에 배치)
  React.useEffect(() => {
    if (step === 'qr-generate' && !qrToken && !isLoading) {
      generateQR();
    }
  }, [step, qrToken, isLoading]);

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

      console.log('❌ [QR-PAYMENT] 키쌍이 없음 - 홈페이지에서 생성 필요');
      Alert.alert(
        '전자서명 키 없음',
        '전자서명 키가 아직 생성되지 않았습니다. 홈페이지로 이동하여 잠시 기다려주세요.',
        [{ text: '확인', onPress: () => router.push('/(tabs)') }]
      );
      return false;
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
      console.log('🔐 [QR-PAYMENT] QR 생성 시작');

      // 1. 서명 이미지 업로드 (있는 경우)
      let signatureImageKey = '';
      if (signatureSvg) {
        try {
          console.log('📤 [QR-PAYMENT] 판매자 서명 이미지 업로드 시작');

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
        damageCompAmount: 300000, // 기본값
        sellerId: currentUser.id,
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

      // 4. 계약서를 정규화된 JSON으로 변환 후 해시 생성
      const canonicalJson = contractToCanonicalJson(standardContract);
      const payloadHash = await sha256Hash(canonicalJson);

      console.log('🔐 [QR-PAYMENT] 정규화된 JSON:', canonicalJson);
      console.log('🔐 [QR-PAYMENT] 페이로드 해시:', payloadHash);

      // 4. 개인키로 전자서명 생성
      const privateKey = await getPrivateKey();
      const keyId = await getKeyId();

      if (!privateKey || !keyId) {
        throw new Error('전자서명 키가 없습니다. 키 생성을 다시 시도해주세요.');
      }

      const userSignature = await signWithPrivateKey(privateKey, payloadHash);
      console.log('✅ [QR-PAYMENT] 전자서명 생성 완료');

      // 5. 계약 초안 제출 (전자서명 포함)
      const draftData = {
        itemId: parseInt(rentalData.itemId),
        dueAt: new Date(rentalData.returnDate).toISOString(),
        dailyRentAmount: parseInt(rentalData.rentalFee) || 10000,
        lateFeeAmt: parseInt(rentalData.lateFee) || 2000,
        damageCompAmount: 300000,
        kid: keyId,
        payloadHash: payloadHash,
        userSigB64u: userSignature,
        imageKey: signatureImageKey,
      };

      console.log('📝 [QR-PAYMENT] 계약 초안 제출:', draftData);
      const draftResponse = await draftContract(draftData);
      const newRentalId = draftResponse.data.rentalId;
      setRentalId(newRentalId);
      console.log('✅ [QR-PAYMENT] 계약 초안 생성 완료:', newRentalId);

      // 2. QR 발급
      const qrData = {
        itemId: parseInt(rentalData.itemId),
        proposedDueAt: new Date(rentalData.returnDate).toISOString(),
        ttlSeconds: 180, // 3분
      };

      console.log('📱 [QR-PAYMENT] QR 발급 요청:', qrData);
      const qrResponse = await issuePickupQR(qrData);
      console.log('✅ [QR-PAYMENT] QR 발급 완료:', qrResponse);

      setQrUrl(qrResponse.data.qrUrl);
      setQrToken(qrResponse.data.qrUrl); // QR 표시용
      setTokenExpiry(180);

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
    } catch (error) {
      console.error('❌ [QR-PAYMENT] QR 생성 실패:', error);
      Alert.alert(
        'QR 생성 실패',
        'QR 코드 생성 중 오류가 발생했습니다. 다시 시도해주세요.',
        [{ text: '확인' }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  // 2단계: QR 스캔 (구매자)
  const handleQRScan = () => {
    // QR 스캔 시뮬레이션 - 구매자용 페이지로 이동
    router.push({
      pathname: '/qr-rental',
      params: {
        postId: rentalData.itemId,
        itemTitle: rentalData.itemTitle,
        itemImage: rentalData.itemImage,
        ownerName: rentalData.ownerName,
        chatRoomId: chatRoomId,
      },
    });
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

      console.log('✅ [QR-PAYMENT] 판매자 서명 완료 - QR 생성 단계로 이동');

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
          대여자가 이 QR 코드를 스캔하면 대여가 시작됩니다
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
        </View>

        <Button
          title="계약 완료"
          onPress={() => setStep('contract-complete')}
          variant="primary"
          size="large"
          icon={Check}
          iconSize={20}
          fullWidth
          style={styles.completeButton}
        />

        <View style={styles.buttonGroup}>
          <Button
            title="QR 스캔 시뮬레이션"
            onPress={handleQRScan}
            variant="secondary"
            size="medium"
            fullWidth
          />
        </View>

        <View style={styles.qrInstructions}>
          <Text style={styles.instructionsTitle}>📱 QR 코드 사용법</Text>
          <Text style={styles.instructionsText}>
            • 대여자가 이 QR 코드를 스캔하면 대여 계약이 시작됩니다{'\n'}• QR
            코드는 3분간 유효합니다{'\n'}• 시간이 지나면 새로 생성해주세요
          </Text>
        </View>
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
        대여자가 이 QR 코드를 스캔하면 대여가 시작됩니다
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
        <Button
          title="QR 스캔 시뮬레이션"
          onPress={handleQRScan}
          variant="primary"
          size="medium"
          style={styles.halfButton}
        />
      </View>

      <View style={styles.qrInstructions}>
        <Text style={styles.instructionsTitle}>📱 QR 코드 사용법</Text>
        <Text style={styles.instructionsText}>
          • 대여자가 이 QR 코드를 스캔하면 대여 계약이 시작됩니다{'\n'}• QR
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
    <View style={styles.signatureStepContainer}>
      <ScrollView style={styles.contractScrollView}>
        <View style={styles.contractSummary}>
          <Text style={styles.contractTitle}>📋 대여 계약서</Text>

          {/* 반납 예정일 선택 섹션 */}
          <View style={styles.dateSelectionSection}>
            <Text style={styles.dateSelectionTitle}>반납 예정일 선택</Text>
            <TouchableOpacity
              style={styles.dateInput}
              onPress={() => setShowDatePicker(true)}
            >
              <Calendar size={16} color={Colors.primary} />
              <Text style={styles.dateInputText}>
                {rentalData.returnDate
                  ? formatDate(selectedDate)
                  : '반납 예정일을 선택하세요'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.contractDetails}>
            <Text style={styles.contractItem}>
              • 대여 물품: {rentalData.itemTitle}
            </Text>
            <Text style={styles.contractItem}>
              • 대여자: {rentalData.ownerName}
            </Text>
            <Text style={styles.contractItem}>
              • 반납 예정일: {rentalData.returnDate || '미선택'}
            </Text>
            <Text style={styles.contractItem}>• 총 대여료: 15,000원/일</Text>
          </View>

          <View style={styles.agreementBox}>
            <Text style={styles.agreementTitle}>📌 대여 약관 및 조건</Text>
            <Text style={styles.agreementText}>
              1. 대여료 및 결제{'\n'}• 대여료는 안전거래 시스템을 통해
              홀딩됩니다{'\n'}• 반납 완료 확인 후 대여자에게 자동 정산됩니다
              {'\n'}• 추가 비용 발생 시 별도 정산이 진행됩니다{'\n\n'}
              2. 반납 및 연체{'\n'}• 약속된 반납일까지 반드시 반납해야 합니다
              {'\n'}• 반납 지연 시 일일 연체료가 자동 부과됩니다{'\n'}• 3일 이상
              연체 시 분실로 간주될 수 있습니다{'\n\n'}
              3. 손상 및 분실{'\n'}• 정상적인 사용으로 인한 마모는 인정됩니다
              {'\n'}• 고의적 손상이나 분실 시 시세 기준으로 보상합니다{'\n'}•
              수리 가능한 손상은 수리비만 청구됩니다{'\n\n'}
              4. 기타 사항{'\n'}• 본 계약은 전자서명으로 법적 효력을 갖습니다
              {'\n'}• 분쟁 발생 시 플랫폼 중재를 통해 해결합니다{'\n'}• 약관
              위반 시 향후 서비스 이용이 제한될 수 있습니다
            </Text>
          </View>
        </View>
      </ScrollView>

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
          minimumDate={new Date()} // 오늘 이후만 선택 가능
          maximumDate={new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)} // 30일 후까지
        />
      )}
    </View>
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
        <Text style={styles.successTitle}>계약 체결 완료!</Text>
        <Text style={styles.successSubtitle}>
          QR 코드가 생성되어 대여 계약이 성공적으로 체결되었습니다
        </Text>
      </View>

      <View style={styles.completeSummary}>
        <Text style={styles.summaryTitle}>✅ 계약 정보</Text>
        <View style={styles.summaryDetails}>
          <Text style={styles.summaryItem}>물건: {rentalData.itemTitle}</Text>
          <Text style={styles.summaryItem}>
            반납일:{' '}
            {rentalData.returnDate ? formatDate(selectedDate) : '미선택'}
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
        title="완료"
        onPress={handleComplete}
        variant="primary"
        size="large"
        icon={Check}
        iconSize={20}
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
    <SafeAreaView style={styles.container} edges={['top']}>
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
  dateSelectionSection: {
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#BAE6FD',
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
});
