import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { Key, Shield, CheckCircle } from 'lucide-react-native';
import Colors from '@/constants/Theme';
import AppText from '@/components/AppText';
import {
  generateKeyPair,
  storePrivateKey,
  storeKeyId,
  getKeyId,
  getPrivateKey,
  forceRegenerateKeys,
} from '@/utils/crypto';
import { registerPublicKey } from '@/api/signature';

const Text = AppText;

interface KeyGenerationStatusProps {
  autoGenerate?: boolean;
  showProgress?: boolean;
  onStatusUpdate?: (hasKeys: boolean) => void;
}

export default function KeyGenerationStatus({
  autoGenerate = true,
  showProgress = true,
  onStatusUpdate,
}: KeyGenerationStatusProps) {
  const [keyStatus, setKeyStatus] = useState<
    'checking' | 'generating' | 'ready' | 'error'
  >('checking');
  const [hasKeyPair, setHasKeyPair] = useState(false);

  const checkAndGenerateKeys = async () => {
    try {
      console.log('🔑 [CRYPTO] 전자서명 키 상태 확인 중...');
      setKeyStatus('checking');

      // 기존 키 확인
      const [existingKeyId, existingPrivateKey] = await Promise.all([
        getKeyId(),
        getPrivateKey(),
      ]);

      if (existingKeyId && existingPrivateKey) {
        console.log('✅ [CRYPTO] 기존 키 발견');
        setHasKeyPair(true);
        setKeyStatus('ready');

        if (onStatusUpdate) {
          onStatusUpdate(true);
        }
        return;
      }

      if (!autoGenerate) {
        console.log('🔑 [CRYPTO] 자동 생성 비활성화됨');
        setKeyStatus('error');
        return;
      }

      console.log('🔑 [CRYPTO] 새 키 쌍 생성 시작...');
      setKeyStatus('generating');

      // 새 키 쌍 생성
      const keyPair = await generateKeyPair();
      console.log('✅ [CRYPTO] 키 쌍 생성 완료');

      // 서버에 공개키 등록
      console.log('🔑 [CRYPTO] 서버에 공개키 등록 중...');
      const response = await registerPublicKey({
        algorithm: 'RSA-PSS-1024/SHA-256', // 백엔드에서 지원하는 알고리즘으로 수정
        publicKeyPem: keyPair.publicKey, // publicKeyPem -> publicKey로 수정
      });

      const keyId = response.data.kid;
      console.log('✅ [CRYPTO] 공개키 등록 완료, KeyID:', keyId);

      // 로컬에 저장
      await Promise.all([
        storeKeyId(keyId),
        storePrivateKey(keyPair.privateKey), // privateKeyPem -> privateKey로 수정
      ]);

      console.log('✅ [CRYPTO] 전자서명 키 설정 완료');
      setHasKeyPair(true);
      setKeyStatus('ready');

      if (onStatusUpdate) {
        onStatusUpdate(true);
      }
    } catch (error) {
      console.error('❌ [CRYPTO] 키 생성/등록 실패:', error);
      setKeyStatus('error');
      setHasKeyPair(false);

      if (onStatusUpdate) {
        onStatusUpdate(false);
      }

      if (autoGenerate) {
        Alert.alert(
          '전자서명 키 생성 실패',
          '전자서명용 키를 생성하는데 실패했습니다. 네트워크 연결을 확인하고 다시 시도해주세요.',
          [
            { text: '다시 시도', onPress: checkAndGenerateKeys },
            { text: '나중에', style: 'cancel' },
          ]
        );
      }
    }
  };

  useEffect(() => {
    checkAndGenerateKeys();
  }, []);

  if (!showProgress) {
    return null;
  }

  const getStatusInfo = () => {
    switch (keyStatus) {
      case 'checking':
        return {
          icon: <Key size={16} color={Colors.primary} />,
          text: '전자서명 키 확인 중...',
          color: Colors.primary,
          backgroundColor: '#EBF8FF',
        };
      case 'generating':
        return {
          icon: <Shield size={16} color={Colors.warning} />,
          text: '전자서명 키 생성 중...',
          color: Colors.warning,
          backgroundColor: '#FFFBEB',
        };
      case 'ready':
        return {
          icon: <CheckCircle size={16} color={Colors.success} />,
          text: '전자서명 준비 완료',
          color: Colors.success,
          backgroundColor: '#F0FDF4',
        };
      case 'error':
        return {
          icon: <Key size={16} color={Colors.error} />,
          text: '전자서명 키 설정 필요',
          color: Colors.error,
          backgroundColor: '#FEF2F2',
        };
      default:
        return {
          icon: <Key size={16} color={Colors.textSecondary} />,
          text: '상태 확인 중...',
          color: Colors.textSecondary,
          backgroundColor: '#F9FAFB',
        };
    }
  };

  const statusInfo = getStatusInfo();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: statusInfo.backgroundColor },
      ]}
    >
      <View style={styles.content}>
        {statusInfo.icon}
        <Text style={[styles.statusText, { color: statusInfo.color }]}>
          {statusInfo.text}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
});
