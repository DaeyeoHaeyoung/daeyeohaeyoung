import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { MapPin } from 'lucide-react-native';
import * as Location from 'expo-location';
import Colors from '@/constants/Theme';
import AppText from '@/components/AppText';

const Text = AppText;

interface LocationHeaderProps {
  defaultLocation?: string;
  showLocationIcon?: boolean;
  refreshLocation?: boolean;
  isExternalLoading?: boolean; // 외부에서 전달받는 로딩 상태
  onLocationUpdate?: (
    locationText: string,
    locationObj?: Location.LocationObject
  ) => void;
}

export default function LocationHeader({
  defaultLocation = '위치를 가져오는 중...',
  showLocationIcon = true,
  refreshLocation = true,
  isExternalLoading = false,
  onLocationUpdate,
}: LocationHeaderProps) {
  const [currentLocation, setCurrentLocation] =
    useState<string>(defaultLocation);
  const [isLoading, setIsLoading] = useState(false);

  const getCurrentLocation = async () => {
    try {
      setIsLoading(true);
      console.log('📍 [LOCATION] 위치 권한 요청 중...');

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('❌ [LOCATION] 위치 권한 거부됨');
        setCurrentLocation('위치 권한이 필요합니다');
        return;
      }

      console.log('✅ [LOCATION] 위치 권한 승인됨');
      console.log('📍 [LOCATION] 현재 위치 가져오는 중...');

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      console.log('📍 [LOCATION] 현재 좌표:', {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      // 역지오코딩으로 주소 가져오기
      const addresses = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      if (addresses.length > 0) {
        const address = addresses[0];
        const locationText = [
          address.city,
          address.district,
          address.subregion,
          address.street,
        ]
          .filter(Boolean)
          .join(' ');

        console.log('✅ [LOCATION] 주소 변환 완료:', locationText);
        setCurrentLocation(locationText || '위치 정보 없음');

        if (onLocationUpdate) {
          onLocationUpdate(locationText, location);
        }
      } else {
        console.log('❌ [LOCATION] 주소 변환 실패');
        setCurrentLocation('위치 정보를 가져올 수 없습니다');
      }
    } catch (error) {
      console.error('❌ [LOCATION] 위치 가져오기 실패:', error);
      setCurrentLocation('위치를 가져올 수 없습니다');

      if (error instanceof Error && error.message.includes('denied')) {
        Alert.alert(
          '위치 권한 필요',
          '위치 기반 서비스를 이용하려면 위치 권한이 필요합니다. 설정에서 권한을 허용해주세요.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const handleLocationPress = () => {
    if (refreshLocation && !isLoading && !isExternalLoading) {
      getCurrentLocation();
    }
  };

  // 내부 로딩 또는 외부 로딩 상태 확인
  const isAnyLoading = isLoading || isExternalLoading;

  return (
    <TouchableOpacity
      style={styles.locationContainer}
      onPress={handleLocationPress}
      disabled={!refreshLocation || isAnyLoading}
      activeOpacity={0.7}
    >
      {showLocationIcon && (
        <MapPin
          size={16}
          color={isAnyLoading ? Colors.textSecondary : Colors.primary}
        />
      )}
      <Text
        style={[
          styles.locationText,
          isAnyLoading && styles.locationTextLoading,
        ]}
        numberOfLines={1}
      >
        {isAnyLoading ? '위치 업데이트 중...' : currentLocation}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  locationText: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginLeft: 6,
    flex: 1,
  },
  locationTextLoading: {
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
});
