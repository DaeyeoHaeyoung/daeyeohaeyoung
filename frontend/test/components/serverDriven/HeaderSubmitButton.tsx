import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Button from '@/components/Button';
import { HeaderButtonConfig } from './types';
import { useFormContext } from './FormContext';
import { createItem, updateItem } from '@/api/itemApi';

// 숫자 포맷팅 유틸리티 함수들
const parseNumberFromFormatted = (value: string): string => {
  return value?.replace(/[^0-9]/g, '') || '0';
};

interface HeaderSubmitButtonProps {
  config: HeaderButtonConfig;
}

export default function HeaderSubmitButton({
  config,
}: HeaderSubmitButtonProps) {
  const [loading, setLoading] = useState(false);
  const { formData, clearForm } = useFormContext();
  const router = useRouter();
  const params = useLocalSearchParams();

  // 수정 모드인지 확인
  const isEditMode = params.mode === 'edit';
  const itemId = params.itemId ? parseInt(params.itemId as string) : null;

  const validateForm = () => {
    const requiredFields = [
      'title',
      'name',
      'dailyRentAmount',
      'damageCompAmount',
      'lateFeeAmt',
      'maxRentalDays',
    ];

    for (const field of requiredFields) {
      if (!formData[field] || formData[field].toString().trim() === '') {
        return false;
      }
    }

    // 위치 정보 확인
    if (!formData.location) {
      return false;
    }

    // 업로드 중인 이미지가 있는지 확인
    if (formData.images) {
      const hasUploadingImages = formData.images.some(
        (img: any) => img.key === null
      );
      if (hasUploadingImages) {
        Alert.alert('알림', '이미지 업로드가 완료될 때까지 기다려주세요.');
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Alert.alert('알림', '필수 항목을 모두 입력해주세요.');
      return;
    }

    const confirmMessage =
      config.action.confirmMessage || '정말 제출하시겠습니까?';
    const confirmTitle = config.action.confirmTitle || '확인';

    Alert.alert(confirmTitle, confirmMessage, [
      { text: '취소', style: 'cancel' },
      {
        text: '확인',
        onPress: async () => {
          setLoading(true);
          try {
            // 첫 번째 이미지의 key 사용 (업로드된 이미지가 있는 경우)
            let imageKey = null;
            if (
              formData.images &&
              formData.images.length > 0 &&
              formData.images[0].key
            ) {
              imageKey =
                formData.images[0].key === 'existing'
                  ? null
                  : formData.images[0].key;
            }

            if (isEditMode && itemId) {
              // 수정 모드
              await updateItem(itemId, {
                title: formData.title,
                name: formData.name,
                description: formData.description || '',
                dailyRentAmount: parseInt(
                  parseNumberFromFormatted(formData.dailyRentAmount)
                ),
                damageCompAmount: parseInt(
                  parseNumberFromFormatted(formData.damageCompAmount)
                ),
                lateFeeAmt: parseInt(
                  parseNumberFromFormatted(formData.lateFeeAmt)
                ),
                maxRentalDays: parseInt(formData.maxRentalDays),
                imageKey,
                location: formData.location!,
              });
            } else {
              // 생성 모드
              await createItem({
                title: formData.title,
                name: formData.name,
                description: formData.description || '',
                dailyRentAmount: parseInt(
                  parseNumberFromFormatted(formData.dailyRentAmount)
                ),
                damageCompAmount: parseInt(
                  parseNumberFromFormatted(formData.damageCompAmount)
                ),
                lateFeeAmt: parseInt(
                  parseNumberFromFormatted(formData.lateFeeAmt)
                ),
                maxRentalDays: parseInt(formData.maxRentalDays),
                imageKey,
                location: formData.location!,
              });
            }

            const successMessage =
              config.action.successMessage || '성공적으로 제출되었습니다.';
            Alert.alert('완료', successMessage, [
              {
                text: '확인',
                onPress: () => {
                  // 폼 데이터 초기화
                  clearForm();
                  // 홈으로 이동
                  router.push('/(tabs)');
                },
              },
            ]);
          } catch (error) {
            Alert.alert('오류', '제출에 실패했습니다.');
            console.error('제출 실패:', error);
          } finally {
            setLoading(false);
          }
        },
      },
    ]);
  };

  return (
    <Button
      title={loading ? config.loadingTitle || '처리 중...' : config.title}
      onPress={handleSubmit}
      variant={config.variant || 'primary'}
      size={config.size || 'small'}
      disabled={loading}
    />
  );
}
