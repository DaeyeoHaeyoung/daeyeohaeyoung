import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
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
    id: 'logout',
    title: '로그아웃',
    icon: LogOut,
    color: '#EF4444',
  },
];

export default function ProfileScreen() {
  const { currentUser: user } = useUser();
  const { logout } = useAuth();
  const router = useRouter();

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

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header title="마이페이지" />

      <ScrollView style={styles.content}>
        {/* 프로필 섹션 */}
        <ProfileSection user={user} />

        {/* 계좌 정보 하이라이트 */}
        <AccountHighlight accountNumber={user.accountNumber || ''} />

        {/* 메뉴 섹션 */}
        <View style={styles.menuSection}>
          {MENU_ITEMS.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.menuItem,
                item.id === 'logout' && styles.logoutMenuItem,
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
                    item.id === 'logout' && styles.logoutMenuTitle,
                  ]}
                >
                  {item.title}
                </Text>
              </View>
              {item.id !== 'logout' && (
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
  logoutMenuItem: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#FEE2E2',
    backgroundColor: '#FEF2F2',
  },
  logoutMenuTitle: {
    color: '#EF4444',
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
});
