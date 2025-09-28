import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  Dimensions,
  StatusBar,
} from 'react-native';
import { CameraView, Camera } from 'expo-camera';
import { X, Flashlight, FlashlightOff } from 'lucide-react-native';
import AppText from './AppText';
import { Colors } from '../constants/Theme';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface QRScannerProps {
  visible: boolean;
  onClose: () => void;
  onScan: (data: string) => void;
  title?: string;
  subtitle?: string;
  isReturn?: boolean; // 반납용 QR 스캔인지 구분
}

const Text = AppText;

export default function QRScanner({
  visible,
  onClose,
  onScan,
  title = 'QR 코드 스캔',
  subtitle = 'QR 코드를 카메라에 맞춰주세요',
  isReturn = false,
}: QRScannerProps) {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [flashEnabled, setFlashEnabled] = useState(false);

  useEffect(() => {
    const getCameraPermissions = async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    };

    if (visible) {
      getCameraPermissions();
      setScanned(false); // 모달이 열릴 때마다 스캔 상태 초기화
    }
  }, [visible]);

  const handleBarCodeScanned = ({
    type,
    data,
  }: {
    type: string;
    data: string;
  }) => {
    console.log('=== 📷 [QR SCANNER] 바코드 스캔 이벤트 발생 ===');
    console.log(
      '🔍 [QR SCANNER] 스캔 상태 확인:',
      scanned ? '이미 스캔됨' : '스캔 가능'
    );

    if (scanned) {
      console.log('⏸️ [QR SCANNER] 이미 스캔된 상태 - 무시');
      return; // 이미 스캔된 경우 무시
    }

    console.log('🎯 [QR SCANNER] 새로운 스캔 처리 시작');
    setScanned(true);

    console.log('📊 [QR SCANNER] 스캔 결과 상세 정보:');
    console.log('  - 바코드 타입:', type);
    console.log('  - 데이터 원본:', data);
    console.log('  - 데이터 길이:', data?.length || 0);
    console.log('  - 데이터 타입:', typeof data);
    console.log('  - 빈 문자열 여부:', !data);
    console.log('  - 공백 제거 후:', data?.trim());
    console.log('  - 유효성 검사:', !!(data && data.trim()) ? '통과' : '실패');

    // QR 데이터 검증
    if (data && data.trim()) {
      console.log('✅ [QR SCANNER] 유효한 QR 데이터 확인됨');
      console.log('🚀 [QR SCANNER] 상위 컴포넌트로 데이터 전달 중...');
      console.log('📤 [QR SCANNER] 전달 데이터:', data);

      onScan(data);

      console.log('🔒 [QR SCANNER] 스캐너 닫기 중...');
      onClose();
      console.log('✅ [QR SCANNER] QR 스캔 프로세스 완료');
    } else {
      console.error('❌ [QR SCANNER] 무효한 QR 데이터!');
      console.error('🚨 [QR SCANNER] 실패 원인 분석:');
      console.error('  - data 존재:', !!data);
      console.error('  - data 값:', data);
      console.error('  - trim() 결과:', data?.trim());
      console.error('  - 최종 검증:', !!(data && data.trim()));

      Alert.alert(
        '스캔 실패',
        '유효하지 않은 QR 코드입니다. 다시 스캔해주세요.',
        [
          {
            text: '확인',
            onPress: () => {
              console.log('🔄 [QR SCANNER] 사용자가 확인 - 스캔 상태 초기화');
              setScanned(false);
            },
          },
        ]
      );
    }
    console.log('=== 📷 [QR SCANNER] 바코드 스캔 이벤트 종료 ===');
  };

  const toggleFlash = () => {
    setFlashEnabled(!flashEnabled);
  };

  if (hasPermission === null) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.permissionContainer}>
          <View style={styles.permissionBox}>
            <Text style={styles.permissionText}>
              카메라 권한을 요청하는 중...
            </Text>
          </View>
        </View>
      </Modal>
    );
  }

  if (hasPermission === false) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.permissionContainer}>
          <View style={styles.permissionBox}>
            <Text style={styles.permissionTitle}>카메라 권한 필요</Text>
            <Text style={styles.permissionText}>
              QR 코드를 스캔하려면 카메라 권한이 필요합니다. 설정에서 카메라
              권한을 허용해주세요.
            </Text>
            <TouchableOpacity style={styles.permissionButton} onPress={onClose}>
              <Text style={styles.permissionButtonText}>확인</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} transparent={false} animationType="slide">
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <View style={styles.container}>
        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <X size={24} color="white" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
          <TouchableOpacity style={styles.flashButton} onPress={toggleFlash}>
            {flashEnabled ? (
              <FlashlightOff size={24} color="white" />
            ) : (
              <Flashlight size={24} color="white" />
            )}
          </TouchableOpacity>
        </View>

        {/* 카메라 뷰 */}
        <View style={styles.cameraContainer}>
          <CameraView
            style={styles.camera}
            facing="back"
            enableTorch={flashEnabled}
            barcodeScannerSettings={{
              barcodeTypes: ['qr', 'pdf417'],
            }}
            onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          />

          {/* 스캔 영역 오버레이 */}
          <View style={styles.overlay}>
            {/* 상단 어두운 영역 */}
            <View style={styles.overlayTop} />

            {/* 중간 영역 (스캔 영역) */}
            <View style={styles.overlayMiddle}>
              <View style={styles.overlaySide} />
              <View style={styles.scanArea}>
                {/* 스캔 프레임 */}
                <View style={styles.scanFrame}>
                  <View
                    style={[
                      styles.corner,
                      styles.topLeft,
                      isReturn && styles.cornerReturn,
                    ]}
                  />
                  <View
                    style={[
                      styles.corner,
                      styles.topRight,
                      isReturn && styles.cornerReturn,
                    ]}
                  />
                  <View
                    style={[
                      styles.corner,
                      styles.bottomLeft,
                      isReturn && styles.cornerReturn,
                    ]}
                  />
                  <View
                    style={[
                      styles.corner,
                      styles.bottomRight,
                      isReturn && styles.cornerReturn,
                    ]}
                  />
                </View>
              </View>
              <View style={styles.overlaySide} />
            </View>

            {/* 하단 어두운 영역 */}
            <View style={styles.overlayBottom}>
              <Text style={styles.instructionText}>
                {scanned ? '스캔 완료!' : 'QR 코드를 화면 중앙에 맞춰주세요'}
              </Text>
            </View>
          </View>
        </View>

        {/* 하단 버튼 영역 */}
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => setScanned(false)}
            disabled={!scanned}
          >
            <Text
              style={[
                styles.retryButtonText,
                !scanned && styles.retryButtonTextDisabled,
              ]}
            >
              다시 스캔
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const scanAreaSize = 250;
const overlayColor = 'rgba(0, 0, 0, 0.7)';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextContainer: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  flashButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  overlayTop: {
    flex: 1,
    backgroundColor: overlayColor,
  },
  overlayMiddle: {
    flexDirection: 'row',
    height: scanAreaSize,
  },
  overlaySide: {
    flex: 1,
    backgroundColor: overlayColor,
  },
  scanArea: {
    width: scanAreaSize,
    height: scanAreaSize,
    position: 'relative',
  },
  scanFrame: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: Colors.primary,
    borderWidth: 3,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  cornerReturn: {
    borderColor: '#EF4444', // 빨간색
  },
  overlayBottom: {
    flex: 1,
    backgroundColor: overlayColor,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  instructionText: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    lineHeight: 24,
  },
  bottomContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 20,
    paddingVertical: 30,
    alignItems: 'center',
  },
  retryButton: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  retryButtonText: {
    fontSize: 16,
    color: 'white',
    fontWeight: '600',
  },
  retryButtonTextDisabled: {
    color: 'rgba(255, 255, 255, 0.5)',
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  permissionBox: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    maxWidth: 300,
  },
  permissionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.textPrimary,
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  permissionButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permissionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.white,
  },
});
