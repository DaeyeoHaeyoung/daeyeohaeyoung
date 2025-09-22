import React, { useEffect } from 'react';
import { Tabs } from 'expo-router';
import {
  Chrome as Home,
  MessageCircle,
  CirclePlus as PlusCircle,
  User,
} from 'lucide-react-native';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ComponentColors } from '@/constants/Theme';
import { useAuth } from '@/stores/authStore';

export default function BottomTab() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isAuthenticated, accessToken } = useAuth();

  // 로그인 상태 확인
  useEffect(() => {
    console.log('🔑 [BOTTOM TAB] isAuthenticated:', isAuthenticated);
    console.log('🔑 [BOTTOM TAB] accessToken 존재:', !!accessToken);
    console.log('🔑 [BOTTOM TAB] accessToken 길이:', accessToken?.length);
    console.log(
      '🔑 [BOTTOM TAB] accessToken 시작:',
      accessToken?.substring(0, 50)
    );
    console.log(
      '🔑 [BOTTOM TAB] accessToken 중간:',
      accessToken?.substring(50, 100)
    );
    console.log(
      '🔑 [BOTTOM TAB] accessToken 끝:',
      accessToken?.substring(accessToken.length - 50)
    );

    if (!isAuthenticated || !accessToken) {
      console.log(
        '❌ [BOTTOM TAB] 로그인되지 않음 - 로그인 화면으로 리다이렉트'
      );
      router.replace('/login');
    }
  }, [isAuthenticated, accessToken, router]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: ComponentColors.tabBar.active,
        tabBarInactiveTintColor: ComponentColors.tabBar.inactive,
        tabBarStyle: {
          backgroundColor: ComponentColors.tabBar.background,
          borderTopWidth: 1,
          borderTopColor: ComponentColors.tabBar.border,
          height: Platform.OS === 'ios' ? 90 : 70 + insets.bottom,
          paddingBottom:
            Platform.OS === 'ios' ? 25 : Math.max(insets.bottom, 10),
          paddingTop: 10,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '홈',
          tabBarIcon: ({ size, color }) => <Home size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: '채팅',
          tabBarIcon: ({ size, color }) => (
            <MessageCircle size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="write"
        options={{
          title: '글쓰기',
          tabBarIcon: ({ size, color }) => (
            <PlusCircle size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: '마이페이지',
          tabBarIcon: ({ size, color }) => <User size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
