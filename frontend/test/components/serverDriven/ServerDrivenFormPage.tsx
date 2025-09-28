import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import Header from '@/components/Header';
import AppText from '@/components/AppText';
import Button from '@/components/Button';
import ServerDrivenRenderer from './ServerDrivenRenderer';
import HeaderSubmitButton from './HeaderSubmitButton';
import { FormProvider } from './FormContext';
import { useServerDrivenConfig } from '@/hooks/useServerDrivenConfig';
import { useUser } from '@/stores/userStore';
import { useAuth } from '@/stores/authStore';
import { getCurrentUser } from '@/api/user';
import Colors from '@/constants/Theme';

const Text = AppText;

interface ServerDrivenFormPageProps {
  pageId: string;
}

// 숫자 포맷팅 유틸리티 함수
const formatNumberWithCommas = (value: string): string => {
  const numericValue = value.replace(/[^0-9]/g, '');
  if (!numericValue) return '';
  return Number(numericValue).toLocaleString();
};

export default function ServerDrivenFormPage({
  pageId,
}: ServerDrivenFormPageProps) {
  const { config, loading, error } = useServerDrivenConfig(pageId);
  const { currentUser: user, setUser } = useUser();
  const { isAuthenticated, accessToken } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams();
  const [isLoadingUser, setIsLoadingUser] = useState(false);

  // 수정 모드인지 확인
  const isEditMode = params.mode === 'edit';
  const itemId = params.itemId ? parseInt(params.itemId as string) : null;
  const initialItemData = params.itemData
    ? JSON.parse(params.itemData as string)
    : null;

  // 초기 폼 데이터 설정
  const initialFormData = isEditMode
    ? {
        title: initialItemData?.title || '',
        name: initialItemData?.name || '',
        description: initialItemData?.description || '',
        dailyRentAmount: initialItemData?.dailyRentAmount
          ? formatNumberWithCommas(initialItemData.dailyRentAmount.toString())
          : '',
        damageCompAmount: initialItemData?.damageCompAmount
          ? formatNumberWithCommas(initialItemData.damageCompAmount.toString())
          : '',
        lateFeeAmt: initialItemData?.lateFeeAmt
          ? formatNumberWithCommas(initialItemData.lateFeeAmt.toString())
          : '',
        maxRentalDays: initialItemData?.maxRentalDays?.toString() || '',
        images: initialItemData?.imageUrl
          ? [
              {
                uri: initialItemData.imageUrl,
                key: initialItemData.imageKey || 'existing',
              },
            ]
          : [],
        location: {
          lat: initialItemData?.location?.lat || 37.5665,
          lng: initialItemData?.location?.lng || 126.978,
        },
      }
    : {
        // 새로 글쓰기일 때는 완전히 빈 상태로 초기화
        title: '',
        name: '',
        description: '',
        dailyRentAmount: '',
        damageCompAmount: '',
        lateFeeAmt: '',
        maxRentalDays: '',
        images: [],
        location: {
          lat: 37.5665,
          lng: 126.978,
        },
      };

  // 사용자 정보 자동 로딩 (기존 로직 유지)
  useEffect(() => {
    const loadUserData = async () => {
      if (!isAuthenticated || !accessToken) {
        console.log(
          '🔒 [SERVER DRIVEN FORM] 인증되지 않음 - 로그인 페이지로 이동'
        );
        router.replace('/login');
        return;
      }

      const hasInvalidStructure =
        (user as any).code || (user as any).message || (user as any).data;
      const isDefaultUser =
        user.name === '김철수' && user.email === 'kim@example.com';
      const isEmptyUser =
        !user.name || !user.email || user.name === '' || user.email === '';

      if (isDefaultUser || isEmptyUser || hasInvalidStructure) {
        console.log('🔄 [SERVER DRIVEN FORM] 사용자 정보 재로딩 필요');
        setIsLoadingUser(true);
        try {
          const userResponse = await getCurrentUser();
          const userData = userResponse.data || userResponse;

          if (!userData || !userData.id) {
            console.warn(
              '⚠️ [SERVER DRIVEN FORM] 서버에서 올바른 사용자 데이터를 받지 못함'
            );
            return;
          }

          setUser({
            id: userData.id,
            name: userData.name || userData.nickname || '사용자',
            email: userData.email,
            profileImage: userData.profileImage || userData.profile_image || '',
            role: userData.role || 'USER',
            location: userData.location || '위치 미설정',
            joinDate: userData.joinDate || new Date().toISOString().slice(0, 7),
            rating: userData.rating || 5.0,
            reviewCount: userData.reviewCount || 0,
            accountNumber: userData.accountNumber || '계좌 미등록',
          });

          console.log('✅ [SERVER DRIVEN FORM] 사용자 정보 업데이트 완료');
        } catch (error) {
          console.error(
            '❌ [SERVER DRIVEN FORM] 사용자 정보 로딩 실패:',
            error
          );
        } finally {
          setIsLoadingUser(false);
        }
      }
    };

    loadUserData();
  }, [isAuthenticated, accessToken, user.name, user.email]);

  const handleRetry = () => {
    setIsLoadingUser(false);
    router.replace(`/(tabs)/write`);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Header title="로딩 중..." />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>페이지를 불러오는 중...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !config) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Header title="오류" />
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>페이지를 불러올 수 없습니다</Text>
          <Text style={styles.errorMessage}>
            {error || '설정을 찾을 수 없습니다.'}
          </Text>
          <Button
            title="다시 시도"
            onPress={handleRetry}
            style={styles.retryButton}
          />
        </View>
      </SafeAreaView>
    );
  }

  // 수정 모드에 따라 제목 변경
  const pageTitle = isEditMode ? '게시글 수정' : config.title;

  // 헤더 버튼 렌더링 함수
  const renderHeaderButton = () => {
    if (!config.headerButton) return undefined;

    // 수정 모드에 따라 버튼 설정 조정
    const buttonConfig = {
      ...config.headerButton,
      title: isEditMode ? '수정' : config.headerButton.title,
      loadingTitle: isEditMode
        ? '수정 중...'
        : config.headerButton.loadingTitle,
      action: {
        ...config.headerButton.action,
        confirmTitle: isEditMode
          ? '게시글 수정'
          : config.headerButton.action.confirmTitle,
        confirmMessage: isEditMode
          ? '대여 글을 수정하시겠습니까?'
          : config.headerButton.action.confirmMessage,
        successMessage: isEditMode
          ? '대여 글이 수정되었습니다.'
          : config.headerButton.action.successMessage,
      },
    };

    return <HeaderSubmitButton config={buttonConfig} />;
  };

  return (
    <FormProvider initialData={initialFormData}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <Header title={pageTitle} right={renderHeaderButton()} />

        <KeyboardAvoidingView
          style={styles.keyboardAvoidingView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        >
          <ScrollView
            style={styles.content}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
          >
            {/* 로딩 상태 표시 */}
            {isLoadingUser && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.loadingText}>
                  사용자 정보를 불러오는 중...
                </Text>
              </View>
            )}

            {/* 서버 드리븐 컴포넌트 렌더링 */}
            <ServerDrivenRenderer components={config.components} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </FormProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#DC2626',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: Colors.primary,
  },
});
