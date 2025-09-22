import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  User,
  CreditCard,
  Settings,
  CircleHelp as HelpCircle,
  ChevronRight,
  LogOut,
} from 'lucide-react-native';
import { useUser } from '@/stores/userStore';
import { useAuth } from '@/stores/authStore';
import Colors from '@/constants/Theme';
import Button from '@/components/Button';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
import AccountHighlight from '@/components/AccountHighlight';
import ProfileSection from '@/components/ProfileSection';
import { deleteCurrentUser, getCurrentUser } from '@/api/user';

const Text = AppText;

const MENU_ITEMS = [
  {
    id: 'account',
    title: '계좌 정보',
    icon: CreditCard,
    color: Colors.primary,
  },
  {
    id: 'my-rentals',
    title: '내가 대여 중',
    icon: User,
    color: '#6B7280',
  },
  {
    id: 'my-listings',
    title: '내가 판매 중',
    icon: User,
    color: '#6B7280',
  },
  {
    id: 'settings',
    title: '설정',
    icon: Settings,
    color: '#6B7280',
  },
  {
    id: 'help',
    title: '고객센터',
    icon: HelpCircle,
    color: '#6B7280',
  },
  {
    id: 'delete-account',
    title: '회원 탈퇴',
    icon: LogOut,
    color: '#DC2626',
  },
  {
    id: 'logout',
    title: '로그아웃',
    icon: LogOut,
    color: '#EF4444',
  },
];

export default function ProfileScreen() {
  const { currentUser: user, setUser, clearUser } = useUser();
  const { logout, isAuthenticated, accessToken } = useAuth();
  const router = useRouter();
  const [isLoadingUser, setIsLoadingUser] = useState(false);

  // 사용자 데이터 확인을 위한 로그
  console.log(
    '👤 [PROFILE] 현재 사용자 데이터:',
    JSON.stringify(user, null, 2)
  );

  // accessToken 간단 출력
  console.log('🔑 [PROFILE] accessToken 전체:', accessToken);

  // 잘못된 데이터 구조 즉시 감지 및 수정
  useEffect(() => {
    const hasInvalidStructure = user.code || user.message || user.data;
    if (hasInvalidStructure) {
      console.log(
        '🚨 [PROFILE] 잘못된 사용자 데이터 구조 감지 - 클리어 후 재로딩'
      );
      clearUser();
    }
  }, []);

  // 사용자 정보 자동 로딩
  useEffect(() => {
    const loadUserData = async () => {
      // 인증되지 않은 경우 로그인 페이지로 이동
      if (!isAuthenticated || !accessToken) {
        console.log('🔒 [PROFILE] 인증되지 않음 - 로그인 페이지로 이동');
        router.replace('/login');
        return;
      }

      // 잘못된 데이터 구조 감지 (API 응답 전체가 저장된 경우)
      const hasInvalidStructure = user.code || user.message || user.data;

      // 사용자 정보가 기본값이거나 비어있는 경우 다시 로드
      const isDefaultUser =
        user.name === '김철수' && user.email === 'kim@example.com';
      const isEmptyUser =
        !user.name || !user.email || user.name === '' || user.email === '';

      if (isDefaultUser || isEmptyUser || hasInvalidStructure) {
        console.log('🔄 [PROFILE] 사용자 정보 재로딩 필요');
        setIsLoadingUser(true);
        try {
          const userResponse = await getCurrentUser();
          console.log('📝 [PROFILE] 서버 응답:', userResponse);

          const userData = userResponse.data || userResponse;
          console.log('👤 [PROFILE] 사용자 데이터:', userData);

          // 서버에서 올바른 사용자 데이터를 받지 못한 경우 처리
          if (!userData || !userData.id) {
            console.warn(
              '⚠️ [PROFILE] 서버에서 올바른 사용자 데이터를 받지 못함'
            );
            return;
          }

          // userStore에 사용자 정보 저장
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

          console.log('✅ [PROFILE] 사용자 정보 업데이트 완료');
        } catch (error) {
          console.error('❌ [PROFILE] 사용자 정보 로딩 실패:', error);
        } finally {
          setIsLoadingUser(false);
        }
      } else {
        console.log('✅ [PROFILE] 사용자 정보 이미 로드됨');
      }
    };

    loadUserData();
  }, [isAuthenticated, accessToken, user.name, user.email]);

  const handleMenuPress = (menuId: string) => {
    switch (menuId) {
      case 'account':
        router.push('/account-history');
        break;
      case 'my-rentals':
        router.push('/my-rentals');
        break;
      case 'my-listings':
        router.push('/my-listings');
        break;
      case 'settings':
        Alert.alert('설정', '설정 화면으로 이동합니다.');
        break;
      case 'help':
        Alert.alert('고객센터', '고객센터 화면으로 이동합니다.');
        break;
      case 'delete-account':
        handleDeleteAccount();
        break;
      case 'logout':
        handleLogout();
        break;
    }
  };

  const handleLogout = () => {
    Alert.alert('로그아웃', '정말 로그아웃하시겠습니까?', [
      {
        text: '취소',
        style: 'cancel',
      },
      {
        text: '로그아웃',
        style: 'destructive',
        onPress: async () => {
          try {
            await logout();
            router.replace('/login');
          } catch (error) {
            console.error('로그아웃 실패:', error);
            // 에러가 발생해도 로그인 페이지로 이동
            router.replace('/login');
          }
        },
      },
    ]);
  };

  const handleTestUserAPI = async () => {
    try {
      console.log('🧪 [API TEST] 유저 정보 조회 API 테스트 시작');
      const userData = await getCurrentUser();
      console.log(
        '✅ [API TEST] 유저 정보 조회 성공:',
        JSON.stringify(userData, null, 2)
      );

      Alert.alert(
        'API 테스트 성공',
        `유저 정보 조회가 성공했습니다!\n\n응답 데이터:\n${JSON.stringify(
          userData,
          null,
          2
        )}`,
        [{ text: '확인' }]
      );
    } catch (error) {
      console.error('❌ [API TEST] 유저 정보 조회 실패:', error);

      let errorMessage = 'API 호출 중 오류가 발생했습니다.';
      if (error?.response?.status === 500) {
        errorMessage =
          '서버 내부 오류 (500)\n서버가 실행되지 않았거나 문제가 있습니다.';
      } else if (error?.response?.status === 401) {
        errorMessage = '인증 오류 (401)\n토큰이 유효하지 않습니다.';
      } else if (error?.response?.status === 404) {
        errorMessage =
          'API를 찾을 수 없음 (404)\n엔드포인트가 존재하지 않습니다.';
      }

      Alert.alert(
        'API 테스트 실패',
        `${errorMessage}\n\n에러 코드: ${
          error?.response?.status || 'Unknown'
        }\n에러 메시지: ${error?.message || 'Unknown error'}`,
        [{ text: '확인' }]
      );
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      '회원 탈퇴',
      '정말로 회원 탈퇴를 하시겠습니까?\n\n탈퇴 시 모든 데이터가 삭제되며 복구할 수 없습니다.',
      [
        {
          text: '취소',
          style: 'cancel',
        },
        {
          text: '탈퇴하기',
          style: 'destructive',
          onPress: () => {
            // 2차 확인
            Alert.alert(
              '최종 확인',
              '회원 탈퇴를 진행하시겠습니까?\n\n이 작업은 되돌릴 수 없습니다.',
              [
                {
                  text: '취소',
                  style: 'cancel',
                },
                {
                  text: '탈퇴',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      console.log('🗑️ [DELETE ACCOUNT] 회원 탈퇴 시작');
                      await deleteCurrentUser();
                      console.log('✅ [DELETE ACCOUNT] 회원 탈퇴 성공');

                      // 로그아웃 처리
                      await logout();
                      console.log('✅ [DELETE ACCOUNT] 로그아웃 완료');

                      // 로그인 페이지로 이동
                      router.replace('/login');

                      Alert.alert(
                        '탈퇴 완료',
                        '회원 탈퇴가 완료되었습니다.\n이용해 주셔서 감사합니다.',
                        [{ text: '확인' }]
                      );
                    } catch (error) {
                      console.error(
                        '❌ [DELETE ACCOUNT] 회원 탈퇴 실패:',
                        error
                      );

                      // 에러 타입에 따른 다른 메시지 표시
                      let errorMessage = '회원 탈퇴 중 오류가 발생했습니다.';

                      if (error?.response?.status === 500) {
                        errorMessage =
                          '서버 내부 오류가 발생했습니다.\n관리자에게 문의해 주세요.';
                      } else if (error?.response?.status === 401) {
                        errorMessage =
                          '인증이 필요합니다.\n다시 로그인해 주세요.';
                      } else if (error?.response?.status === 403) {
                        errorMessage =
                          '권한이 없습니다.\n관리자에게 문의해 주세요.';
                      } else if (error?.response?.status === 404) {
                        errorMessage = '사용자를 찾을 수 없습니다.';
                      }

                      Alert.alert(
                        '탈퇴 실패',
                        `${errorMessage}\n\n에러 코드: ${
                          error?.response?.status || 'Unknown'
                        }\n에러 메시지: ${error?.message || 'Unknown error'}`,
                        [{ text: '확인' }]
                      );
                    }
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header title="마이페이지" />

      <ScrollView style={styles.content}>
        {/* 로딩 상태 표시 */}
        {isLoadingUser && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>사용자 정보를 불러오는 중...</Text>
          </View>
        )}

        {/* 프로필 섹션 */}
        <ProfileSection user={user} />

        {/* 디버깅: 유저 정보 표시 */}
        <View style={styles.debugSection}>
          <Text style={styles.debugTitle}>
            🔍 현재 유저 정보 (API에서 조회됨)
          </Text>
          <View style={styles.debugContent}>
            <Text style={styles.debugText}>ID: {user.id}</Text>
            <Text style={styles.debugText}>이름: {user.name}</Text>
            <Text style={styles.debugText}>이메일: {user.email}</Text>
            <Text style={styles.debugText}>역할: {user.role}</Text>
            <Text style={styles.debugText}>위치: {user.location}</Text>
            <Text style={styles.debugText}>가입일: {user.joinDate}</Text>
            <Text style={styles.debugText}>평점: {user.rating}</Text>
            <Text style={styles.debugText}>리뷰 수: {user.reviewCount}</Text>
            <Text style={styles.debugText}>계좌: {user.accountNumber}</Text>
          </View>

          {/* API 테스트 버튼 */}
          <Button
            title="🔄 유저 정보 API 테스트"
            onPress={handleTestUserAPI}
            style={styles.testButton}
          />
        </View>

        {/* 계좌 정보 하이라이트 */}
        <AccountHighlight accountNumber={user.accountNumber || ''} />

        {/* 메뉴 섹션 */}
        <View style={styles.menuSection}>
          {MENU_ITEMS.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.menuItem,
                (item.id === 'logout' || item.id === 'delete-account') &&
                  styles.dangerMenuItem,
              ]}
              onPress={() => handleMenuPress(item.id)}
            >
              <View style={styles.menuLeft}>
                <item.icon size={20} color={item.color} />
                <Text
                  variant="body"
                  weight="medium"
                  style={[
                    styles.menuTitle,
                    (item.id === 'logout' || item.id === 'delete-account') &&
                      styles.dangerMenuTitle,
                  ]}
                >
                  {item.title}
                </Text>
              </View>
              {item.id !== 'logout' && item.id !== 'delete-account' && (
                <ChevronRight size={16} color="#9CA3AF" />
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* 통계 섹션 */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>나의 대여 현황</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>5</Text>
              <Text style={styles.statLabel}>대여 중</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>23</Text>
              <Text style={styles.statLabel}>총 거래</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>12</Text>
              <Text style={styles.statLabel}>내 글</Text>
            </View>
          </View>
        </View>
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
  menuSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuTitle: {
    marginLeft: 12,
  },
  dangerMenuItem: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#FEE2E2',
    backgroundColor: '#FEF2F2',
  },
  dangerMenuTitle: {
    color: '#DC2626',
  },
  statsSection: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    margin: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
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
    marginBottom: 12,
  },
  debugContent: {
    gap: 4,
  },
  debugText: {
    fontSize: 12,
    color: '#6C757D',
    fontFamily: 'monospace',
  },
  testButton: {
    marginTop: 12,
    backgroundColor: '#007AFF',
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
});
