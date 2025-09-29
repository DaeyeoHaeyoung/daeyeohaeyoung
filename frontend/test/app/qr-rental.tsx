import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  ScrollView,
  Platform,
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
import Colors from '@/constants/Theme';
import Header from '@/components/Header';
import Button from '@/components/Button';
import Stepper from '@/components/Stepper';
import AppText from '@/components/AppText';
import KeyGenerationStatus from '@/components/serverDriven/KeyGenerationStatus';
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
import { scanPickupQR, getContractJSON, submitSignature } from '@/api/rental';
import { registerPublicKey } from '@/api/signature';
import { uploadImageToS3, svgToPngBlob } from '@/api/utils';
import { useUser } from '@/stores/userStore';

const Text = AppText;

interface RentalQRData {
  itemId: string;
  itemTitle: string;
  itemImage: string;
  lenderName: string; // 빌려주는 사람
  rentalFee: string;
  returnDate: string;
  lateFee: string;
  borrowerName: string; // 빌리는 사람
}

export default function QRRentalScreen() {
  const params = useLocalSearchParams();
  const {
    postId,
    itemTitle,
    itemImage,
    ownerName,
    chatRoomId,
    qrToken, // QR 스캔으로 받은 토큰
    qrData,
    scannedItemId,
    scannedReturnDate,
    scannedRentalFee,
  } = params;
  const router = useRouter();
  const { currentUser } = useUser();

  const [step, setStep] = useState<'contract' | 'signature' | 'complete'>(
    'contract'
  );
  const [showSignature, setShowSignature] = useState(false);
  const [signatureSvg, setSignatureSvg] = useState<string>('');
  const [isGeneratingKeys, setIsGeneratingKeys] = useState(false);
  const [hasKeyPair, setHasKeyPair] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [hasContractCompleted, setHasContractCompleted] = useState(false);
  const hasContractCompletedRef = useRef(false);

  // hasContractCompleted 상태가 변경될 때 ref도 업데이트
  useEffect(() => {
    hasContractCompletedRef.current = hasContractCompleted;
  }, [hasContractCompleted]);

  const [rentalId, setRentalId] = useState<string>('');
  const [contractData, setContractData] = useState<any>(null);
  const [signUploadUrl, setSignUploadUrl] = useState<string>('');
  const [signUploadKey, setSignUploadKey] = useState<string>('');
  const [rentalData, setRentalData] = useState<RentalQRData>({
    itemId: (scannedItemId as string) || (postId as string) || '1',
    itemTitle: (itemTitle as string) || '캠핑 텐트 대여 (4인용)',
    itemImage: (itemImage as string) || '',
    lenderName: (ownerName as string) || '김철수', // 빌려주는 사람
    rentalFee: (scannedRentalFee as string) || '15,000원/일',
    returnDate: (scannedReturnDate as string) || '2024-01-20',
    lateFee: '5,000원/일',
    borrowerName: currentUser.name || '사용자', // 빌리는 사람 (현재 사용자)
  });

  // 서버에서 받은 실제 계약 데이터
  const [serverContractData, setServerContractData] = useState<any>(null);

  const signatureRef = useRef<any>(null);

  // 컴포넌트 마운트 시 QR 스캔 실행
  useEffect(() => {
    handleQRScan();
  }, []);

  // 날짜 포맷팅 함수
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long',
    });
  };

  // 전자서명 키쌍 확인 (백그라운드에서 비동기 확인)
  const checkAndGenerateKeys = async () => {
    try {
      console.log('🔐 [QR-RENTAL] 키쌍 확인 시작');

      // 비동기로 키 확인 (UI 블로킹 방지)
      const [keyId, privateKey] = await Promise.all([
        getKeyId(),
        getPrivateKey(),
      ]);

      if (keyId && privateKey) {
        console.log('✅ [QR-RENTAL] 기존 키쌍 발견');
        setHasKeyPair(true);
        return true;
      }

      console.log('⏳ [QR-RENTAL] 키쌍이 없거나 생성 중 - 백그라운드 대기');

      // 키가 없으면 잠시 대기 후 재확인 (백그라운드 키 생성 고려)
      setTimeout(async () => {
        const [retryKeyId, retryPrivateKey] = await Promise.all([
          getKeyId(),
          getPrivateKey(),
        ]);

        if (retryKeyId && retryPrivateKey) {
          console.log('✅ [QR-RENTAL] 백그라운드 키 생성 완료 - 자동 진행');
          setHasKeyPair(true);
        } else {
          Alert.alert(
            '전자서명 키 생성 중',
            '전자서명 키가 백그라운드에서 생성 중입니다. 홈에서 잠시 기다려주세요.',
            [{ text: '홈으로', onPress: () => router.push('/(tabs)') }]
          );
        }
      }, 2000); // 2초 후 재확인

      return false;
    } catch (error) {
      console.error('❌ [QR-RENTAL] 키쌍 확인 실패:', error);
      return false;
    }
  };

  // QR 스캔 및 계약서 조회
  const handleQRScan = async () => {
    try {
      setIsLoading(true);
      console.log('📱 [QR-RENTAL] QR 스캔 시작');

      // 실제 QR에서 추출한 토큰 사용
      const actualToken = qrToken as string;
      console.log('🔍 [QR-RENTAL] 사용할 토큰:', actualToken);

      if (!actualToken) {
        throw new Error('QR 토큰이 없습니다.');
      }

      // QR 스캔 API 호출
      const scanResponse = await scanPickupQR({
        token: actualToken,
        filename: 'signature.png',
      });

      console.log('✅ [QR-RENTAL] QR 스캔 성공:', scanResponse);

      const {
        rentalId: newRentalId,
        signUploadUrl,
        signUploadKey,
      } = scanResponse.data;
      setRentalId(newRentalId);
      setSignUploadUrl(signUploadUrl);
      setSignUploadKey(signUploadKey);

      // 계약 JSON 조회
      const contractResponse = await getContractJSON(newRentalId);
      console.log('📋 [QR-RENTAL] 계약 JSON 조회 완료:', contractResponse);
      setContractData(contractResponse.data);
      setServerContractData(contractResponse.data);

      // 서버 데이터로 렌탈 정보 업데이트
      if (contractResponse.data?.payload) {
        const payload = contractResponse.data.payload;
        setRentalData((prev) => ({
          ...prev,
          itemId: payload.itemId?.toString() || prev.itemId,
          returnDate: payload.dueAt
            ? new Date(payload.dueAt).toISOString().split('T')[0]
            : prev.returnDate,
          rentalFee: payload.dailyRentAmount
            ? `${payload.dailyRentAmount.toLocaleString()}원/일`
            : prev.rentalFee,
          lateFee: payload.lateFeeAmt
            ? `${payload.lateFeeAmt.toLocaleString()}원/일`
            : prev.lateFee,
        }));
      }

      // 계약서 확인 단계로 이동
      setStep('contract');
    } catch (error) {
      console.error('❌ [QR-RENTAL] QR 스캔 실패:', error);
      Alert.alert(
        'QR 스캔 실패',
        'QR 코드 스캔 중 오류가 발생했습니다. 다시 시도해주세요.',
        [{ text: '확인' }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  // 계약서 서명 생성 및 제출
  const generateContractSignature = async () => {
    try {
      console.log('📝 [QR-RENTAL] 계약서 서명 생성 시작');
      console.log('📋 [QR-RENTAL] 계약 데이터 존재 여부:', !!contractData);
      console.log('🆔 [QR-RENTAL] 렌탈 ID:', rentalId);

      if (!contractData || !rentalId) {
        throw new Error('계약 데이터 또는 렌탈 ID가 없습니다.');
      }

      const { canonicalJson, payloadHashSha256 } = contractData;
      console.log('📋 [QR-RENTAL] 계약 데이터:', canonicalJson);
      console.log('🔐 [QR-RENTAL] 페이로드 해시:', payloadHashSha256);

      // 개인키로 서명
      console.log('🔑 [QR-RENTAL] 키 정보 조회 시작');
      const privateKey = await getPrivateKey();
      const keyId = await getKeyId();
      console.log('🔑 [QR-RENTAL] 키 정보:', {
        keyId: keyId ? '있음' : '없음',
        privateKey: privateKey ? '있음' : '없음',
      });

      if (!privateKey || !keyId) {
        throw new Error('키 정보를 찾을 수 없습니다.');
      }

      // 백엔드 스펙에 따라 정규화된 JSON에서 직접 서명
      console.log('✍️ [QR-RENTAL] 개인키로 서명 생성 시작');
      const signature = await signWithPrivateKeyFromData(
        privateKey,
        canonicalJson
      );
      console.log('✅ [QR-RENTAL] 전자서명 생성 완료');

      // 서명 이미지 업로드
      let uploadedImageKey = signUploadKey;
      console.log('🖼️ [QR-RENTAL] 서명 이미지 처리:', {
        hasSignatureSvg: !!signatureSvg,
        hasUploadUrl: !!signUploadUrl,
        uploadKey: signUploadKey,
      });

      if (signatureSvg && signUploadUrl) {
        try {
          console.log('📤 [QR-RENTAL] 서명 이미지 업로드 시작');
          // SVG를 PNG Blob으로 변환
          const pngBlob = await svgToPngBlob(signatureSvg);
          await uploadImageToS3(signUploadUrl, pngBlob);
          console.log('✅ [QR-RENTAL] 서명 이미지 업로드 완료');
        } catch (uploadError) {
          console.warn('⚠️ [QR-RENTAL] 이미지 업로드 실패:', uploadError);
          uploadedImageKey = ''; // 이미지 없이 진행
        }
      } else {
        console.log('⚠️ [QR-RENTAL] 서명 이미지 없음 - 이미지 없이 진행');
      }

      // 서명 제출
      const submitData = {
        kid: keyId,
        payloadHash: payloadHashSha256,
        userSigB64u: signature,
        imageKey: uploadedImageKey,
      };

      console.log('📤 [QR-RENTAL] 서명 제출 시작:', submitData);
      const submitResponse = await submitSignature(rentalId, submitData);
      console.log('✅ [QR-RENTAL] 서명 제출 완료:', submitResponse);

      return {
        keyId,
        payloadHash: payloadHashSha256,
        signature,
        response: submitResponse,
      };
    } catch (error) {
      console.error('❌ [QR-RENTAL] 계약서 서명 생성 실패:', error);
      throw error;
    }
  };

  // 서명 완료
  const handleSignature = async (signature: string) => {
    try {
      console.log(
        '🖊️ [QR-RENTAL] 서명 완료 시작:',
        signature ? '서명 있음' : '서명 없음'
      );
      setSignatureSvg(signature);
      setShowSignature(false);

      console.log('🔑 [QR-RENTAL] 전자서명 키쌍 확인/생성 시작');
      // 전자서명 키쌍 확인/생성
      const keysReady = await checkAndGenerateKeys();
      if (!keysReady) {
        console.log('❌ [QR-RENTAL] 키쌍 준비 실패');
        return;
      }
      console.log('✅ [QR-RENTAL] 키쌍 준비 완료');

      console.log('📝 [QR-RENTAL] 계약서 전자서명 생성 시작');
      // 계약서 전자서명 생성
      const signatureData = await generateContractSignature();
      console.log('✅ [QR-RENTAL] 전자서명 완료:', signatureData);

      // 계약 완료 페이지로 이동
      setTimeout(() => {
        setStep('complete');
      }, 100);
    } catch (error) {
      console.error('❌ [QR-RENTAL] 서명 처리 실패:', error);
      Alert.alert(
        '서명 실패',
        '전자서명 처리 중 오류가 발생했습니다. 다시 시도해주세요.',
        [{ text: '확인' }]
      );
    }
  };

  // 완료
  const handleComplete = () => {
    // 채팅방으로 돌아가기 (렌탈 상태 업데이트를 위해)
    if (chatRoomId) {
      router.push({
        pathname: '/chat-room/[id]',
        params: {
          id: Array.isArray(chatRoomId) ? chatRoomId[0] : chatRoomId,
          rentalStatus: 'active', // 렌탈 상태를 active로 전달
          rentalId: rentalId,
        },
      });
    } else {
      // 채팅방 ID가 없으면 메인 페이지로 이동
      router.push('/(tabs)');
    }
  };

  // 계약서 보기 단계
  const renderContractStep = () => (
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
            <View style={styles.contractDetails}>
              <Text style={styles.contractItem}>
                • 대여 물품: {rentalData.itemTitle}
              </Text>
              <Text style={styles.contractItem}>
                • 빌려주는 사람: {rentalData.lenderName}
              </Text>
              <Text style={styles.contractItem}>
                • 빌리는 사람: {rentalData.borrowerName}
              </Text>
              <Text style={styles.contractItem}>
                • 반납 예정일: {formatDate(rentalData.returnDate)}
              </Text>
              <Text style={styles.contractItem}>
                • 일일 대여료: {rentalData.rentalFee}
              </Text>
              <Text style={styles.contractItem}>
                • 연체료: {rentalData.lateFee}
              </Text>
              {serverContractData?.payload?.damageCompAmount && (
                <Text style={styles.contractItem}>
                  • 파손 보상금:{' '}
                  {serverContractData.payload.damageCompAmount.toLocaleString()}
                  원
                </Text>
              )}
            </View>

            <View style={styles.agreementBox}>
              <Text style={styles.agreementTitle}>📌 대여 약관 및 조건</Text>
              <Text style={styles.agreementText}>
                1. 대여료 및 결제{'\n'}• 대여료는 안전거래 시스템을 통해
                홀딩됩니다
                {'\n'}• 반납 완료 확인 후 대여자에게 자동 정산됩니다
                {'\n'}• 추가 비용 발생 시 별도 정산이 진행됩니다{'\n\n'}
                2. 반납 및 연체{'\n'}• 약속된 반납일까지 반드시 반납해야 합니다
                {'\n'}• 반납 지연 시 일일 연체료가 자동 부과됩니다{'\n'}• 3일
                이상 연체 시 분실로 간주될 수 있습니다{'\n\n'}
                3. 손상 및 분실{'\n'}• 정상적인 사용으로 인한 마모는 인정됩니다
                {'\n'}• 고의적 손상이나 분실 시 시세 기준으로 보상합니다{'\n'}•
                수리 가능한 손상은 수리비만 청구됩니다{'\n\n'}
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
                onPress={() => setStep('signature')}
                variant="secondary"
                size="medium"
                icon={FileText}
                iconSize={20}
                fullWidth
              />
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );

  // 전자서명 단계
  const renderSignatureStep = () => (
    <ScrollView
      style={styles.scrollContainer}
      contentContainerStyle={styles.stepContainer}
    >
      <Text style={styles.stepTitle}>전자서명</Text>
      <Text style={styles.stepSubtitle}>대여 계약서에 서명해주세요</Text>

      <View style={styles.contractSummary}>
        <Text style={styles.contractTitle}>📋 대여 계약서</Text>

        <View style={styles.contractDetails}>
          <Text style={styles.contractItem}>
            • 대여 물품: {rentalData.itemTitle}
          </Text>
          <Text style={styles.contractItem}>
            • 빌려주는 사람: {rentalData.lenderName}
          </Text>
          <Text style={styles.contractItem}>
            • 빌리는 사람: {rentalData.borrowerName}
          </Text>
          <Text style={styles.contractItem}>
            • 반납 예정일: {formatDate(rentalData.returnDate)}
          </Text>
          <Text style={styles.contractItem}>
            • 일일 대여료: {rentalData.rentalFee}
          </Text>
          <Text style={styles.contractItem}>
            • 연체료: {rentalData.lateFee}
          </Text>
          {serverContractData?.payload?.damageCompAmount && (
            <Text style={styles.contractItem}>
              • 파손 보상금:{' '}
              {serverContractData.payload.damageCompAmount.toLocaleString()}원
            </Text>
          )}
        </View>

        <View style={styles.agreementBox}>
          <Text style={styles.agreementTitle}>📌 대여 약관 및 조건</Text>
          <Text style={styles.agreementText}>
            1. 대여료 및 결제{'\n'}• 대여료는 안전거래 시스템을 통해 홀딩됩니다
            {'\n'}• 반납 완료 확인 후 빌려주는 사람에게 자동 정산됩니다
            {'\n'}• 추가 비용 발생 시 별도 정산이 진행됩니다{'\n\n'}
            2. 반납 및 연체{'\n'}• 약속된 반납일까지 반드시 반납해야 합니다
            {'\n'}• 반납 지연 시 일일 연체료가 자동 부과됩니다{'\n'}• 3일 이상
            연체 시 분실로 간주될 수 있습니다{'\n\n'}
            3. 손상 및 분실{'\n'}• 정상적인 사용으로 인한 마모는 인정됩니다
            {'\n'}• 고의적 손상이나 분실 시 시세 기준으로 보상합니다{'\n'}• 수리
            가능한 손상은 수리비만 청구됩니다{'\n\n'}
            4. 기타 사항{'\n'}• 본 계약은 전자서명으로 법적 효력을 갖습니다
            {'\n'}• 분쟁 발생 시 플랫폼 중재를 통해 해결합니다{'\n'}• 약관 위반
            시 향후 서비스 이용이 제한될 수 있습니다
          </Text>
        </View>
      </View>

      <View style={styles.signatureSection}>
        <Text style={styles.signatureSectionTitle}>전자서명</Text>
        <Text style={styles.signatureSectionSubtitle}>
          위 약관에 동의하며 아래에 서명해주세요
        </Text>

        {/* 전자서명 상태 표시 */}
        {isGeneratingKeys && (
          <View style={styles.keyStatusBox}>
            <Text style={styles.keyStatusText}>🔐 전자서명 키 생성 중...</Text>
          </View>
        )}

        {hasKeyPair && !isGeneratingKeys && (
          <View style={styles.keyStatusBox}>
            <Text style={styles.keyStatusText}>✅ 전자서명 준비 완료</Text>
          </View>
        )}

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

      {signatureSvg && (
        <Button
          title="계약 완료"
          onPress={() => {
            setHasContractCompleted(true);
            hasContractCompletedRef.current = true;
            setStep('complete');
          }}
          variant="primary"
          size="large"
          fullWidth
        />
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
            <SignatureCapture
              ref={signatureRef}
              style={styles.signatureCanvas}
              onOK={handleSignature}
              onEmpty={() => Alert.alert('알림', '서명을 해주세요.')}
              descriptionText=""
              clearText="지우기"
              confirmText="서명 완료"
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
                  display: block;
                  padding: 16px;
                  background-color: #FFFFFF;
                }
                .m-signature-pad--footer button {
                  width: 100%;
                  height: 48px;
                  background-color: #2563EB;
                  color: #FFFFFF;
                  border: none;
                  border-radius: 12px;
                  font-size: 16px;
                  font-weight: 600;
                  cursor: pointer;
                }
                .m-signature-pad--footer button:hover {
                  background-color: #1D4ED8;
                }
              `}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </ScrollView>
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
        <Text style={styles.successTitle}>대여 계약 완료!</Text>
        <Text style={styles.successSubtitle}>
          전자서명이 완료되어 대여 계약이 성공적으로 체결되었습니다
        </Text>
      </View>

      <View style={styles.completeSummary}>
        <Text style={styles.summaryTitle}>✅ 계약 정보</Text>
        <View style={styles.summaryDetails}>
          <Text style={styles.summaryItem}>물건: {rentalData.itemTitle}</Text>
          <Text style={styles.summaryItem}>
            빌려주는 사람: {rentalData.lenderName}
          </Text>
          <Text style={styles.summaryItem}>
            빌리는 사람: {rentalData.borrowerName}
          </Text>
          <Text style={styles.summaryItem}>
            반납일: {formatDate(rentalData.returnDate)}
          </Text>
          <Text style={styles.summaryItem}>
            일일 대여료: {rentalData.rentalFee}
          </Text>
          {serverContractData?.payload?.damageCompAmount && (
            <Text style={styles.summaryItem}>
              파손 보상금:{' '}
              {serverContractData.payload.damageCompAmount.toLocaleString()}원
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

  const getCurrentStepContent = () => {
    switch (step) {
      case 'contract':
        return renderContractStep();
      case 'signature':
        return renderSignatureStep();
      case 'complete':
        return renderCompleteStep();
      default:
        return renderContractStep();
    }
  };

  const getStepIndex = () => {
    const steps = ['contract', 'signature', 'complete'];
    return steps.indexOf(step);
  };

  const stepNames = ['계약서 확인', '전자서명', '완료'];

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
  contractSummary: {
    backgroundColor: '#F9FAFB',
    padding: 20,
    borderRadius: 12,
    marginBottom: 24,
  },
  contractTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 20,
  },
  contractDetails: {
    marginBottom: 20,
  },
  contractItem: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 6,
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
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  summaryDetails: {
    gap: 8,
    marginBottom: 16,
  },
  summaryItem: {
    fontSize: 14,
    color: '#374151',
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
});
