import React, { useState, useRef } from 'react';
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

export default function QRRentalScreen() {
  const params = useLocalSearchParams();
  const {
    postId,
    itemTitle,
    itemImage,
    ownerName,
    chatRoomId,
    qrData,
    scannedItemId,
    scannedReturnDate,
    scannedRentalFee,
  } = params;
  const router = useRouter();

  const [step, setStep] = useState<'contract' | 'signature' | 'complete'>(
    'contract'
  );
  const [showSignature, setShowSignature] = useState(false);
  const [signatureSvg, setSignatureSvg] = useState<string>('');
  const [rentalData, setRentalData] = useState<RentalQRData>({
    itemId: (scannedItemId as string) || (postId as string) || '1',
    itemTitle: (itemTitle as string) || '캠핑 텐트 대여 (4인용)',
    itemImage: (itemImage as string) || '',
    ownerName: (ownerName as string) || '김철수',
    rentalFee: (scannedRentalFee as string) || '15,000원/일',
    returnDate: (scannedReturnDate as string) || '2024-01-20',
    lateFee: '5,000원/일',
    renterName: '이영희',
  });

  const signatureRef = useRef<any>(null);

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

  // 서명 완료
  const handleSignature = (signature: string) => {
    setSignatureSvg(signature);
    setShowSignature(false);
    // 계약 완료 페이지로 이동
    setTimeout(() => {
      setStep('complete');
    }, 100);
  };

  // 완료
  const handleComplete = () => {
    // 메인 페이지(홈 탭)로 이동
    router.push('/(tabs)');
  };

  // 계약서 보기 단계
  const renderContractStep = () => (
    <ScrollView
      style={styles.scrollContainer}
      contentContainerStyle={styles.stepContainer}
    >
      <Text
        variant="title"
        weight="bold"
        align="center"
        style={styles.stepTitle}
      >
        대여 계약서 확인
      </Text>
      <Text style={styles.stepSubtitle}>
        대여 조건을 확인하고 계약서에 서명해주세요
      </Text>

      <View style={styles.contractSummary}>
        <Text style={styles.contractTitle}>📋 대여 계약서</Text>

        <View style={styles.contractDetails}>
          <Text style={styles.contractItem}>
            • 대여 물품: {rentalData.itemTitle}
          </Text>
          <Text style={styles.contractItem}>
            • 대여자: {rentalData.ownerName}
          </Text>
          <Text style={styles.contractItem}>
            • 대여자: {rentalData.renterName}
          </Text>
          <Text style={styles.contractItem}>
            • 반납 예정일: {formatDate(rentalData.returnDate)}
          </Text>
          <Text style={styles.contractItem}>
            • 총 대여료: {rentalData.rentalFee}
          </Text>
          <Text style={styles.contractItem}>
            • 연체료: {rentalData.lateFee}
          </Text>
        </View>

        <View style={styles.agreementBox}>
          <Text style={styles.agreementTitle}>📌 대여 약관 및 조건</Text>
          <Text style={styles.agreementText}>
            1. 대여료 및 결제{'\n'}• 대여료는 안전거래 시스템을 통해 홀딩됩니다
            {'\n'}• 반납 완료 확인 후 대여자에게 자동 정산됩니다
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

      <Button
        title="계약서에 서명하기"
        onPress={() => setStep('signature')}
        variant="primary"
        size="large"
        icon={FileText}
        iconSize={20}
        fullWidth
      />
    </ScrollView>
  );

  // 전자서명 단계
  const renderSignatureStep = () => (
    <View style={styles.signatureStepContainer}>
      <Text style={styles.stepTitle}>전자서명</Text>
      <Text style={styles.stepSubtitle}>대여 계약서에 서명해주세요</Text>

      <ScrollView style={styles.contractScrollView}>
        <View style={styles.contractSummary}>
          <Text style={styles.contractTitle}>📋 대여 계약서</Text>

          <View style={styles.contractDetails}>
            <Text style={styles.contractItem}>
              • 대여 물품: {rentalData.itemTitle}
            </Text>
            <Text style={styles.contractItem}>
              • 대여자: {rentalData.ownerName}
            </Text>
            <Text style={styles.contractItem}>
              • 대여자: {rentalData.renterName}
            </Text>
            <Text style={styles.contractItem}>
              • 반납 예정일: {formatDate(rentalData.returnDate)}
            </Text>
            <Text style={styles.contractItem}>
              • 총 대여료: {rentalData.rentalFee}
            </Text>
            <Text style={styles.contractItem}>
              • 연체료: {rentalData.lateFee}
            </Text>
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

      {signatureSvg && (
        <Button
          title="계약 완료"
          onPress={() => setStep('complete')}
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
                  setStep('complete');
                }, 100);
              }}
              variant="primary"
              size="medium"
              fullWidth
            />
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
            반납일: {formatDate(rentalData.returnDate)}
          </Text>
          <Text style={styles.summaryItem}>
            총 대여료: {rentalData.rentalFee}
          </Text>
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
  signatureStepContainer: {
    flex: 1,
    padding: 16,
  },
  contractScrollView: {
    flex: 1,
    marginBottom: 16,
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
});
