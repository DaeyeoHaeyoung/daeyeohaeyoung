import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { Package } from 'lucide-react-native';
import * as Location from 'expo-location';
import Colors from '@/constants/Theme';
import AppText from '@/components/AppText';
import RentalPostCard, {
  RentalPostCardData,
} from '@/components/RentalPostCard';
import { getItems, ItemResponse } from '@/api/itemApi';
import { getTimeAgo } from '@/utils/timeUtils';

const Text = AppText;

interface RentalItemsGridProps {
  emptyMessage?: string;
  emptySubMessage?: string;
  refreshEnabled?: boolean;
  loadMoreEnabled?: boolean;
  pageSize?: number;
  onItemPress?: (item: RentalPostCardData) => void;
  onRefresh?: () => void;
  onLoadMore?: (lastItemId: number) => void;
  onSetRefreshTrigger?: (trigger: () => void) => void;
  userLocation?: Location.LocationObject; // 사용자 현재 위치
}

// 두 GPS 좌표 간의 거리 계산 (하버사인 공식)
const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371; // 지구 반지름 (km)
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // km 단위
  return distance;
};

// 거리를 사용자 친화적인 문자열로 변환
const formatDistance = (distance: number): string => {
  if (distance < 0.1) {
    return '100m 이내';
  } else if (distance < 1) {
    return `${Math.round(distance * 1000)}m`;
  } else if (distance < 10) {
    return `${distance.toFixed(1)}km`;
  } else {
    return `${Math.round(distance)}km`;
  }
};

export default function RentalItemsGrid({
  emptyMessage = '아직 등록된 대여 물품이 없습니다',
  emptySubMessage = '첫 번째 물품을 등록해보세요!',
  refreshEnabled = true,
  loadMoreEnabled = true,
  pageSize = 10,
  onItemPress,
  onRefresh,
  onLoadMore,
  onSetRefreshTrigger,
  userLocation,
}: RentalItemsGridProps) {
  const [items, setItems] = useState<RentalPostCardData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [lastCursorId, setLastCursorId] = useState<number | undefined>();

  const loadItems = async (reset = false, showRefreshing = false) => {
    try {
      // GPS 위치가 설정되지 않은 경우 API 호출 방지
      if (!userLocation) {
        console.log(
          '📍 [HOME] GPS 위치가 설정되지 않아 목록 로딩을 건너뜁니다.'
        );
        return;
      }

      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setIsLoading(true);
      }

      const cursorId = reset ? undefined : lastCursorId;

      console.log('📍 [HOME] GPS 위치 확인됨 - 목록 로딩 시작:', {
        latitude: userLocation.coords.latitude,
        longitude: userLocation.coords.longitude,
      });

      const response = await getItems(cursorId, pageSize);
      const itemsData = response || [];

      // ItemResponse를 RentalPostCardData로 변환 (위치 정보 포함)
      const transformedItems: RentalPostCardData[] = await Promise.all(
        itemsData.map(async (item: ItemResponse) => {
          // 각 아이템의 위치를 주소로 변환
          let locationAddress = '위치 정보 없음';
          try {
            if (item.location && item.location.lat && item.location.lng) {
              const addresses = await Location.reverseGeocodeAsync({
                latitude: item.location.lat,
                longitude: item.location.lng,
              });

              if (addresses.length > 0) {
                const addr = addresses[0];
                const addressParts = [];

                // 시/구/동 정보로 간단한 주소 구성
                if (addr.city) addressParts.push(addr.city);
                if (addr.district) addressParts.push(addr.district);
                if (addr.subregion) addressParts.push(addr.subregion); // 동/읍/면 정보
                if (addr.street) addressParts.push(addr.street);

                locationAddress =
                  addressParts.length > 0
                    ? addressParts.join(' ')
                    : '위치 정보 없음';

                // 광역시/특별시 제거로 간결화
                locationAddress = locationAddress
                  .replace(/서울특별시\s*/, '')
                  .replace(/부산광역시\s*/, '')
                  .replace(/대구광역시\s*/, '')
                  .replace(/인천광역시\s*/, '')
                  .replace(/광주광역시\s*/, '')
                  .replace(/대전광역시\s*/, '')
                  .replace(/울산광역시\s*/, '')
                  .replace(/세종특별자치시\s*/, '')
                  .trim();
              }
            }
          } catch (error) {
            console.error(
              '❌ [HOME] 위치 변환 실패 (아이템 ID:',
              item.id,
              '):',
              error
            );
          }

          // 사용자 위치와 아이템 위치 간의 거리 계산
          let distanceText = '';
          if (
            userLocation &&
            userLocation.coords &&
            item.location &&
            item.location.lat &&
            item.location.lng
          ) {
            const distance = calculateDistance(
              userLocation.coords.latitude,
              userLocation.coords.longitude,
              item.location.lat,
              item.location.lng
            );
            distanceText = formatDistance(distance);

            console.log(`📍 [HOME] 거리 계산 (아이템 ${item.id}):`, {
              userLocation: {
                lat: userLocation.coords.latitude,
                lng: userLocation.coords.longitude,
              },
              itemLocation: {
                lat: item.location.lat,
                lng: item.location.lng,
              },
              distance: distance.toFixed(2) + 'km',
              formatted: distanceText,
            });
          } else {
            // 거리 계산 불가 - 조용히 처리 (디버그 로그만)
            console.log(`📍 [HOME] 거리 계산 불가 (아이템 ${item.id}):`, {
              hasUserLocation: !!userLocation,
              hasItemLocation: !!(item.location?.lat && item.location?.lng),
            });
          }

          return {
            id: item.id.toString(),
            title: item.title,
            price: `${item.dailyRentAmount.toLocaleString()}원/일`,
            period:
              item.maxRentalDays > 0
                ? `${item.maxRentalDays}일 대여 가능`
                : '대여 가능',
            location: locationAddress, // 실제 변환된 주소 사용
            distance: distanceText, // 실제 계산된 거리
            image: item.imageUrl || null,
            timeAgo: getTimeAgo(item.createdAt), // 실제 시간 계산
            userId: item.ownerId?.toString(),
            status: item.status, // API에서 받은 실제 상태
            ownerName: item.ownerName || '익명',
            ownerReliabilityTemp: item.ownerReliabilityTemp || 36.5,
          };
        })
      );

      if (reset) {
        setItems(transformedItems);
      } else {
        setItems((prev) => [...prev, ...transformedItems]);
      }

      // 다음 페이지 로딩을 위한 커서 업데이트
      if (transformedItems.length > 0) {
        const lastItem = itemsData[itemsData.length - 1];
        setLastCursorId(lastItem.id);
      }

      // 더 불러올 데이터가 있는지 확인
      setHasMore(itemsData.length === pageSize);

      console.log('✅ [HOME] 아이템 목록 로딩 완료:', {
        totalItems: reset
          ? transformedItems.length
          : items.length + transformedItems.length,
        hasMore: itemsData.length === pageSize,
      });
    } catch (error: any) {
      console.error('❌ [HOME] 아이템 목록 로딩 실패:', error);
      console.error('❌ [HOME] 에러 메시지:', error.message);
      console.error('❌ [HOME] 에러 응답:', error.response?.data);

      // 개발 모드에서는 더 상세한 에러 정보 표시
      if (__DEV__) {
        console.error('❌ [HOME] 전체 에러 객체:', error);
      }

      Alert.alert(
        '오류',
        '대여 물품 목록을 불러오는데 실패했습니다.\n' +
          (error.message || '네트워크 연결을 확인해주세요.')
      );
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadItems(true);

    // 새로고침 트리거 등록
    if (onSetRefreshTrigger) {
      onSetRefreshTrigger(() => {
        setLastCursorId(undefined);
        loadItems(true, true);
      });
    }
  }, [onSetRefreshTrigger]);

  const handleRefresh = () => {
    if (onRefresh) {
      onRefresh();
    } else {
      setLastCursorId(undefined);
      loadItems(true, true);
    }
  };

  const handleLoadMore = () => {
    if (!isLoading && hasMore && lastCursorId) {
      if (onLoadMore) {
        onLoadMore(lastCursorId);
      } else {
        loadItems(false);
      }
    }
  };

  const handleItemPress = (item: RentalPostCardData) => {
    if (onItemPress) {
      onItemPress(item);
    }
  };

  if (items.length === 0 && !isLoading) {
    // 위치 정보가 없을 때와 일반적인 빈 상태를 구분
    const isLocationMissing = !userLocation;
    const displayMessage = isLocationMissing
      ? '위치 정보를 가져오는 중입니다'
      : emptyMessage;
    const displaySubMessage = isLocationMissing
      ? '위치 권한을 허용하고 잠시만 기다려주세요'
      : emptySubMessage;

    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.emptyContainer}
        refreshControl={
          refreshEnabled ? (
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          ) : undefined
        }
      >
        <View style={styles.emptyStateContainer}>
          <Package size={64} color={Colors.textSecondary} />
          <Text style={styles.emptyMessage}>{displayMessage}</Text>
          <Text style={styles.emptySubMessage}>{displaySubMessage}</Text>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.gridContainer}
      refreshControl={
        refreshEnabled ? (
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        ) : undefined
      }
      onScroll={({ nativeEvent }) => {
        const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
        const paddingToBottom = 20;

        if (
          layoutMeasurement.height + contentOffset.y >=
          contentSize.height - paddingToBottom
        ) {
          handleLoadMore();
        }
      }}
      scrollEventThrottle={400}
    >
      {items.map((item) => (
        <View key={item.id} style={styles.cardContainer}>
          <RentalPostCard post={item} onPress={() => handleItemPress(item)} />
        </View>
      ))}

      {isLoading && items.length > 0 && (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>
            더 많은 아이템을 불러오는 중...
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  gridContainer: {
    padding: 16,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyStateContainer: {
    alignItems: 'center',
  },
  emptyMessage: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubMessage: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
  },
  cardContainer: {
    marginBottom: 16,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
});
