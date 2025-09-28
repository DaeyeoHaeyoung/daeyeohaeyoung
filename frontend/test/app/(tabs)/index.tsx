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
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);

  // 사용자 위치 가져오기
  const getUserLocation = async () => {
    setIsLoadingLocation(true);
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
    } finally {
      setIsLoadingLocation(false);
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
    // 위치 로딩 상태 핸들러
    getLocationLoadingState: () => isLoadingLocation,
  };

  // 홈 화면이 포커스될 때마다 위치 정보 가져오기 후 새로고침 실행
  useFocusEffect(
    React.useCallback(() => {
      const initializeHomeScreen = async () => {
        // 1. 먼저 위치 정보 가져오기
        console.log('📍 [HOME] 위치 정보 가져오기 시작');
        const location = await getUserLocation();

        // 2. 위치 정보를 가져온 후에만 새로고침 실행
        if (location && refreshTriggerRef.current) {
          console.log('📍 [HOME] 위치 정보 확인됨 - 목록 새로고침 실행');
          refreshTriggerRef.current();
        } else {
          console.log('📍 [HOME] 위치 정보 없음 - 목록 로딩 건너뜀');
        }
      };

      initializeHomeScreen();
    }, [])
  );

  return <ServerDrivenPage pageId="home" actionHandlers={actionHandlers} />;
}
