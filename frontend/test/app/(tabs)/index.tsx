import React, { useRef, useState } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';
import ServerDrivenPage from '@/components/serverDriven/ServerDrivenPage';
import { RentalPostCardData } from '@/components/RentalPostCard';

export default function HomeScreen() {
  const router = useRouter();
  const refreshTriggerRef = useRef<(() => void) | null>(null);
  const [userLocation, setUserLocation] =
    useState<Location.LocationObject | null>(null);

  // 사용자 위치 가져오기
  const getUserLocation = async () => {
    try {
      console.log('📍 [HOME] 사용자 위치 가져오기 시작');
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('❌ [HOME] 위치 권한 거부됨');
        return null;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      console.log('✅ [HOME] 사용자 위치 획득:', {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      setUserLocation(location);
      return location;
    } catch (error) {
      console.error('❌ [HOME] 위치 가져오기 실패:', error);
      return null;
    }
  };

  const actionHandlers = {
    onItemPress: (item: RentalPostCardData) => {
      router.push(`/post/${item.id}`);
    },
    onRefresh: () => {
      // RentalItemsGrid에서 자체적으로 처리
    },
    onLoadMore: (lastItemId: number) => {
      // RentalItemsGrid에서 자체적으로 처리
    },
    // 새로고침 트리거 함수를 저장할 수 있는 핸들러
    setRefreshTrigger: (trigger: () => void) => {
      refreshTriggerRef.current = trigger;
    },
    // 사용자 위치 가져오기 핸들러
    getUserLocation: () => userLocation,
  };

  // 홈 화면이 포커스될 때마다 새로고침 실행 및 위치 정보 가져오기
  useFocusEffect(
    React.useCallback(() => {
      // 위치 정보 가져오기
      getUserLocation();

      // 새로고침 실행
      if (refreshTriggerRef.current) {
        refreshTriggerRef.current();
      }
    }, [])
  );

  return <ServerDrivenPage pageId="home" actionHandlers={actionHandlers} />;
}
