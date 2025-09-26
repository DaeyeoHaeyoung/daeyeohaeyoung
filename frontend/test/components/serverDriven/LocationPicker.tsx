import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { MapPin, RefreshCw } from 'lucide-react-native';
import * as Location from 'expo-location';
import AppText from '@/components/AppText';
import { LocationPickerProps } from './types';
import { useFormContext } from './FormContext';

const Text = AppText;

export default function LocationPicker({
  title,
  autoDetect = false,
  showRefreshButton = true,
  hint,
}: LocationPickerProps) {
  const { formData, updateField } = useFormContext();
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null
  );
  const [address, setAddress] = useState<string>('위치 확인 중...');
  const [isLoadingLocation, setIsLoadingLocation] = useState(autoDetect);

  useEffect(() => {
    if (autoDetect) {
      getLocation();
    }
  }, [autoDetect]);

  const getLocation = async () => {
    try {
      console.log('📍 [LOCATION PICKER] 위치 권한 요청 시작');
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('❌ [LOCATION PICKER] 위치 권한이 거부됨');
        setAddress('위치 권한이 필요합니다');
        setIsLoadingLocation(false);
        return;
      }

      console.log('✅ [LOCATION PICKER] 위치 권한 허용됨');
      console.log('📍 [LOCATION PICKER] 현재 위치 가져오기 시작');

      let currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      console.log('📍 [LOCATION PICKER] 위치 정보 획득:', {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
        accuracy: currentLocation.coords.accuracy,
      });

      setLocation(currentLocation);

      // 폼의 위치 정보 업데이트
      updateField('location', {
        lat: currentLocation.coords.latitude,
        lng: currentLocation.coords.longitude,
      });

      // 주소로 변환
      console.log('🏠 [LOCATION PICKER] 주소 변환 시작');
      const addresses = await Location.reverseGeocodeAsync({
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      });

      if (addresses.length > 0) {
        const addr = addresses[0];
        const addressParts = [];

        if (addr.city) addressParts.push(addr.city);
        if (addr.district) addressParts.push(addr.district);
        if (addr.street) addressParts.push(addr.street);

        const formattedAddress =
          addressParts.length > 0 ? addressParts.join(' ') : '주소 정보 없음';

        console.log('🏠 [LOCATION PICKER] 주소 변환 완료:', formattedAddress);
        setAddress(formattedAddress);
      } else {
        console.log('⚠️ [LOCATION PICKER] 주소 변환 실패');
        setAddress('주소 정보를 가져올 수 없습니다');
      }
    } catch (error) {
      console.error('❌ [LOCATION PICKER] 위치 정보 가져오기 실패:', error);
      setAddress('위치 정보를 가져올 수 없습니다');
    } finally {
      setIsLoadingLocation(false);
    }
  };

  const refreshLocation = async () => {
    setIsLoadingLocation(true);
    setAddress('위치 확인 중...');
    await getLocation();
  };

  return (
    <View style={styles.container}>
      {title && <Text style={styles.title}>{title}</Text>}

      <View style={styles.locationContainer}>
        <View style={styles.locationInfo}>
          <MapPin size={20} color="#6B7280" />
          <Text
            variant="body"
            style={[
              styles.locationText,
              { color: isLoadingLocation ? '#9CA3AF' : '#374151' },
            ]}
          >
            {address}
          </Text>
        </View>

        {showRefreshButton && (
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={refreshLocation}
            disabled={isLoadingLocation}
          >
            <RefreshCw
              size={18}
              color={isLoadingLocation ? '#9CA3AF' : '#6B7280'}
            />
          </TouchableOpacity>
        )}
      </View>

      {hint && (
        <Text variant="caption" color="secondary" style={styles.hint}>
          {hint}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  locationText: {
    marginLeft: 8,
    flex: 1,
  },
  refreshButton: {
    padding: 4,
  },
  hint: {
    marginTop: 8,
    lineHeight: 16,
  },
});
