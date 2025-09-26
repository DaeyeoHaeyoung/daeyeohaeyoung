import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Header from '@/components/Header';
import AppText from '@/components/AppText';
import Button from '@/components/Button';
import ServerDrivenRenderer from './ServerDrivenRenderer';
import { useServerDrivenConfig } from '@/hooks/useServerDrivenConfig';
import { useUser } from '@/stores/userStore';
import { useAuth } from '@/stores/authStore';
import { getCurrentUser } from '@/api/user';
import Colors from '@/constants/Theme';

const Text = AppText;

interface ServerDrivenPageProps {
  pageId: string;
  actionHandlers?: Record<string, Function>;
}

export default function ServerDrivenPage({
  pageId,
  actionHandlers,
}: ServerDrivenPageProps) {
  const { config, loading, error } = useServerDrivenConfig(pageId);
  const { currentUser: user, setUser, clearUser } = useUser();
  const { isAuthenticated, accessToken } = useAuth();
  const router = useRouter();
  const [isLoadingUser, setIsLoadingUser] = useState(false);

  // 사용자 정보 자동 로딩 (기존 로직 유지)
  useEffect(() => {
    const loadUserData = async () => {
      if (!isAuthenticated || !accessToken) {
        console.log('🔒 [SERVER DRIVEN] 인증되지 않음 - 로그인 페이지로 이동');
        router.replace('/login');
        return;
      }

      const hasInvalidStructure = user.code || user.message || user.data;
      const isDefaultUser =
        user.name === '김철수' && user.email === 'kim@example.com';
      const isEmptyUser =
        !user.name || !user.email || user.name === '' || user.email === '';

      if (isDefaultUser || isEmptyUser || hasInvalidStructure) {
        console.log('🔄 [SERVER DRIVEN] 사용자 정보 재로딩 필요');
        setIsLoadingUser(true);
        try {
          const userResponse = await getCurrentUser();
          const userData = userResponse.data || userResponse;

          if (!userData || !userData.id) {
            console.warn(
              '⚠️ [SERVER DRIVEN] 서버에서 올바른 사용자 데이터를 받지 못함'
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

          console.log('✅ [SERVER DRIVEN] 사용자 정보 업데이트 완료');
        } catch (error) {
          console.error('❌ [SERVER DRIVEN] 사용자 정보 로딩 실패:', error);
        } finally {
          setIsLoadingUser(false);
        }
      }
    };

    loadUserData();
  }, [isAuthenticated, accessToken, user.name, user.email]);

  const handleRetry = () => {
    // 설정을 다시 로드하기 위해 상태 초기화
    setIsLoadingUser(false);
    // 강제로 useEffect 재실행을 위해 키 변경
    router.replace(`/(tabs)/profile`);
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

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header title={config.title} />

      <ScrollView style={styles.content}>
        {/* 로딩 상태 표시 */}
        {isLoadingUser && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>사용자 정보를 불러오는 중...</Text>
          </View>
        )}

        {/* 디버깅 섹션 (개발 중에만 표시) */}
        {__DEV__ && (
          <View style={styles.debugSection}>
            <Text style={styles.debugTitle}>🔍 서버 드리븐 UI 디버그</Text>
            <Text style={styles.debugText}>페이지 ID: {config.pageId}</Text>
            <Text style={styles.debugText}>버전: {config.version}</Text>
            <Text style={styles.debugText}>
              컴포넌트 수: {config.components.length}
            </Text>
            <Text style={styles.debugText}>
              컴포넌트: {config.components.map((c) => c.type).join(', ')}
            </Text>
          </View>
        )}

        {/* 서버 드리븐 컴포넌트 렌더링 */}
        <ServerDrivenRenderer
          components={config.components}
          actionHandlers={actionHandlers}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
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
  debugSection: {
    backgroundColor: '#F8F9FA',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  debugTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#495057',
    marginBottom: 8,
  },
  debugText: {
    fontSize: 12,
    color: '#6C757D',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
});
