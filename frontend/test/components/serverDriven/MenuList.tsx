import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import {
  User,
  CreditCard,
  Settings,
  CircleHelp as HelpCircle,
  ChevronRight,
  LogOut,
  Package,
  Calendar,
  Search,
  Trash2,
  Bell,
} from 'lucide-react-native';
import AppText from '@/components/AppText';
import { useAuth } from '@/stores/authStore';
import { deleteCurrentUser } from '@/api/user';
import { NotificationSettings } from '@/components/NotificationSettings';
import { MenuListProps, ServerDrivenAction } from './types';

const Text = AppText;

// 아이콘 매핑
const iconMap = {
  User: User,
  CreditCard: CreditCard,
  Settings: Settings,
  HelpCircle: HelpCircle,
  LogOut: LogOut,
  package: Package,
  calendar: Calendar,
  'credit-card': CreditCard,
  search: Search,
  settings: Settings,
  'help-circle': HelpCircle,
  'log-out': LogOut,
  'trash-2': Trash2,
  bell: Bell,
};

export default function MenuList({
  title,
  variant = 'default',
  items,
}: MenuListProps) {
  const router = useRouter();
  const { logout } = useAuth();
  const [modalComponent, setModalComponent] = useState<string | null>(null);

  const handleAction = async (action: ServerDrivenAction) => {
    switch (action.type) {
      case 'navigate':
        if (action.target) {
          router.push(action.target as any);
        }
        break;

      case 'alert':
        Alert.alert(action.title || '알림', action.message || '');
        break;

      case 'confirm':
        Alert.alert(action.title || '확인', action.message || '', [
          {
            text: action.cancelText || '취소',
            style: 'cancel',
          },
          {
            text: action.confirmText || '확인',
            style:
              action.onConfirm?.type === 'logout' ||
              action.onConfirm?.type === 'deleteAccount'
                ? 'destructive'
                : 'default',
            onPress: () => {
              if (action.onConfirm) {
                handleAction(action.onConfirm);
              }
            },
          },
        ]);
        break;

      case 'logout':
        try {
          await logout();
          router.replace('/login');
        } catch (error) {
          console.error('로그아웃 실패:', error);
          router.replace('/login');
        }
        break;

      case 'deleteAccount':
        // 2차 확인
        Alert.alert('최종 확인', '이 작업은 되돌릴 수 없습니다.', [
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
                console.error('❌ [DELETE ACCOUNT] 회원 탈퇴 실패:', error);

                let errorMessage = '회원 탈퇴 중 오류가 발생했습니다.';
                if ((error as any)?.response?.status === 500) {
                  errorMessage =
                    '서버 내부 오류가 발생했습니다.\n관리자에게 문의해 주세요.';
                } else if ((error as any)?.response?.status === 401) {
                  errorMessage = '인증이 필요합니다.\n다시 로그인해 주세요.';
                }

                Alert.alert('탈퇴 실패', errorMessage, [{ text: '확인' }]);
              }
            },
          },
        ]);
        break;

      case 'component':
        console.log(`Component action: ${action.component}`);
        setModalComponent(action.component || null);
        break;
    }
  };

  const isDanger = variant === 'danger';

  const renderModalComponent = () => {
    switch (modalComponent) {
      case 'NotificationSettings':
        return <NotificationSettings />;
      default:
        return null;
    }
  };

  return (
    <>
      <View style={[styles.container, isDanger && styles.dangerContainer]}>
        {title && <Text style={styles.title}>{title}</Text>}
        {items.map((item, index) => {
          const IconComponent = iconMap[item.icon as keyof typeof iconMap];
          const isLast = index === items.length - 1;

          return (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.menuItem,
                !isLast && styles.menuItemBorder,
                isDanger && styles.dangerMenuItem,
              ]}
              onPress={() => handleAction(item.action)}
            >
              <View style={styles.menuLeft}>
                {IconComponent && (
                  <IconComponent size={20} color={item.color} />
                )}
                <Text
                  variant="body"
                  weight="medium"
                  style={[styles.menuTitle, isDanger && styles.dangerMenuTitle]}
                >
                  {item.title}
                </Text>
              </View>
              {!isDanger && <ChevronRight size={16} color="#9CA3AF" />}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 모달로 컴포넌트 표시 */}
      <Modal
        visible={modalComponent !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalComponent(null)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setModalComponent(null)}
            >
              <Text style={styles.closeButtonText}>닫기</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.modalContent}>{renderModalComponent()}</View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  dangerContainer: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#FEE2E2',
    backgroundColor: '#FEF2F2',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    paddingVertical: 12,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  menuItemBorder: {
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
    backgroundColor: 'transparent',
  },
  dangerMenuTitle: {
    color: '#DC2626',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  closeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  closeButtonText: {
    fontSize: 16,
    color: '#3B82F6',
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
  },
});
