import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MapPin, RefreshCw } from 'lucide-react-native';
import * as Location from 'expo-location';
import { ComponentColors } from '@/constants/Theme';
import Button from '@/components/Button';
import Input from '@/components/Input';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
import ImagePicker, { ImageData } from '@/components/ImagePicker';
import {
  createItem,
  ItemCreateRequest,
  updateItem,
  ItemUpdateRequest,
} from '@/api/itemApi';
import { useRouter, useLocalSearchParams } from 'expo-router';

const Text = AppText;

// 숫자 포맷팅 유틸리티 함수들
const formatNumberWithCommas = (value: string): string => {
  // 숫자가 아닌 문자 제거
  const numericValue = value.replace(/[^0-9]/g, '');

  // 빈 문자열이면 그대로 반환
  if (!numericValue) return '';

  // 콤마 추가
  return Number(numericValue).toLocaleString();
};

const parseNumberFromFormatted = (value: string): string => {
  // 콤마 제거하고 숫자만 반환
  return value.replace(/[^0-9]/g, '');
};

interface RentalForm {
  title: string;
  name: string;
  description: string;
  dailyRentAmount: string;
  damageCompAmount: string;
  lateFeeAmt: string;
  maxRentalDays: string;
  images: ImageData[];
  location: {
    lat: number;
    lng: number;
  };
}

// CATEGORIES 배열 삭제됨

export default function WriteScreen() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const params = useLocalSearchParams();

  // 수정 모드인지 확인
  const isEditMode = params.mode === 'edit';
  const itemId = params.itemId ? parseInt(params.itemId as string) : null;
  const initialItemData = params.itemData
    ? JSON.parse(params.itemData as string)
    : null;
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null
  );
  const [address, setAddress] = useState<string>(
    initialItemData?.location ? '수정 모드 - 기존 위치 사용' : '위치 확인 중...'
  );
  const [isLoadingLocation, setIsLoadingLocation] = useState(!isEditMode);
  const [form, setForm] = useState<RentalForm>({
    title: initialItemData?.title || '',
    name: initialItemData?.name || '',
    description: initialItemData?.description || '',
    dailyRentAmount: initialItemData?.dailyRentAmount
      ? formatNumberWithCommas(initialItemData.dailyRentAmount.toString())
      : '',
    damageCompAmount: initialItemData?.damageCompAmount
      ? formatNumberWithCommas(initialItemData.damageCompAmount.toString())
      : '',
    lateFeeAmt: initialItemData?.lateFeeAmt
      ? formatNumberWithCommas(initialItemData.lateFeeAmt.toString())
      : '',
    maxRentalDays: initialItemData?.maxRentalDays?.toString() || '',
    images: initialItemData?.imageUrl
      ? [
          {
            uri: initialItemData.imageUrl,
            key: initialItemData.imageKey || 'existing',
          },
        ]
      : [],
    location: {
      lat: initialItemData?.location?.lat || 37.5665, // 기본 위치 (GPS로 업데이트됨)
      lng: initialItemData?.location?.lng || 126.978,
    },
  });

  useEffect(() => {
    // 수정 모드가 아닐 때만 위치 정보 가져오기
    if (!isEditMode) {
      getLocation();
    }
  }, []);

  // 숫자 입력 핸들러들
  const handleDailyRentAmountChange = (text: string) => {
    const formatted = formatNumberWithCommas(text);
    setForm((prev) => ({ ...prev, dailyRentAmount: formatted }));
  };

  const handleDamageCompAmountChange = (text: string) => {
    const formatted = formatNumberWithCommas(text);
    setForm((prev) => ({ ...prev, damageCompAmount: formatted }));
  };

  const handleLateFeeAmtChange = (text: string) => {
    const formatted = formatNumberWithCommas(text);
    setForm((prev) => ({ ...prev, lateFeeAmt: formatted }));
  };

  const handleSubmit = async () => {
    if (
      !form.title ||
      !form.name ||
      !form.dailyRentAmount ||
      !form.damageCompAmount ||
      !form.lateFeeAmt ||
      !form.maxRentalDays
    ) {
      Alert.alert('알림', '필수 항목을 모두 입력해주세요.');
      return;
    }

    // 위치 정보 확인 (수정 모드가 아닐 때만)
    if (
      !isEditMode &&
      (!location ||
        address === '위치 권한이 필요합니다' ||
        address === '위치 정보를 가져올 수 없습니다')
    ) {
      Alert.alert(
        '위치 정보 필요',
        '정확한 위치 정보가 필요합니다. 새로고침 버튼을 눌러 위치를 다시 가져오세요.'
      );
      return;
    }

    // 업로드 중인 이미지가 있는지 확인
    const hasUploadingImages = form.images.some((img) => img.key === null);
    if (hasUploadingImages) {
      Alert.alert('알림', '이미지 업로드가 완료될 때까지 기다려주세요.');
      return;
    }

    const actionText = isEditMode ? '수정' : '등록';
    const confirmMessage = isEditMode
      ? '대여 글을 수정하시겠습니까?'
      : '대여 글을 등록하시겠습니까?';

    Alert.alert(`게시글 ${actionText}`, confirmMessage, [
      { text: '취소', style: 'cancel' },
      {
        text: actionText,
        onPress: async () => {
          setLoading(true);
          try {
            // 첫 번째 이미지의 key 사용 (업로드된 이미지가 있는 경우)
            let imageKey = null;
            if (form.images.length > 0 && form.images[0].key) {
              // 기존 이미지인 경우 'existing' 키를 null로 변환
              imageKey =
                form.images[0].key === 'existing' ? null : form.images[0].key;
            }

            if (isEditMode && itemId) {
              // 수정 모드
              await updateItem(itemId, {
                title: form.title,
                name: form.name,
                description: form.description,
                dailyRentAmount: parseInt(
                  parseNumberFromFormatted(form.dailyRentAmount)
                ),
                damageCompAmount: parseInt(
                  parseNumberFromFormatted(form.damageCompAmount)
                ),
                lateFeeAmt: parseInt(parseNumberFromFormatted(form.lateFeeAmt)),
                maxRentalDays: parseInt(form.maxRentalDays),
                imageKey,
                location: form.location,
              });
            } else {
              // 생성 모드
              await createItem({
                title: form.title,
                name: form.name,
                description: form.description,
                dailyRentAmount: parseInt(
                  parseNumberFromFormatted(form.dailyRentAmount)
                ),
                damageCompAmount: parseInt(
                  parseNumberFromFormatted(form.damageCompAmount)
                ),
                lateFeeAmt: parseInt(parseNumberFromFormatted(form.lateFeeAmt)),
                maxRentalDays: parseInt(form.maxRentalDays),
                imageKey,
                location: form.location,
              });
            }

            Alert.alert('완료', `대여 글이 ${actionText}되었습니다.`, [
              {
                text: '확인',
                onPress: () => router.back(),
              },
            ]);
          } catch (error) {
            Alert.alert('오류', `게시글 ${actionText}에 실패했습니다.`);
            console.error(`게시글 ${actionText} 실패:`, error);
          } finally {
            setLoading(false);
          }
        },
      },
    ]);
  };

  const handleImagesChange = (images: ImageData[]) => {
    setForm((prev) => ({ ...prev, images }));
  };

  const getLocation = async () => {
    try {
      console.log('📍 [WRITE] 위치 권한 요청 시작');
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('❌ [WRITE] 위치 권한이 거부됨');
        setAddress('위치 권한이 필요합니다');
        setIsLoadingLocation(false);
        return;
      }

      console.log('✅ [WRITE] 위치 권한 허용됨');
      console.log('📍 [WRITE] 현재 위치 가져오기 시작');

      let currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      console.log('📍 [WRITE] 위치 정보 획득:', {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
        accuracy: currentLocation.coords.accuracy,
      });

      setLocation(currentLocation);

      // 폼의 위치 정보 업데이트
      setForm((prev) => ({
        ...prev,
        location: {
          lat: currentLocation.coords.latitude,
          lng: currentLocation.coords.longitude,
        },
      }));

      // 주소로 변환
      console.log('🏠 [WRITE] 주소 변환 시작');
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

        console.log('🏠 [WRITE] 주소 변환 완료:', formattedAddress);
        setAddress(formattedAddress);
      } else {
        console.log('⚠️ [WRITE] 주소 변환 실패');
        setAddress('주소 정보를 가져올 수 없습니다');
      }
    } catch (error) {
      console.error('❌ [WRITE] 위치 정보 가져오기 실패:', error);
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
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header
        title={isEditMode ? '게시글 수정' : '대여 글쓰기'}
        right={
          <Button
            title={
              loading ? (isEditMode ? '수정 중...' : '등록 중...') : '완료'
            }
            onPress={handleSubmit}
            variant="primary"
            size="small"
            disabled={loading}
          />
        }
      />

      <ScrollView style={styles.form}>
        {/* 이미지 업로드 */}
        <ImagePicker
          images={form.images}
          onImagesChange={handleImagesChange}
          maxImages={5}
          title="사진"
        />

        {/* 제목 */}
        <View style={styles.section}>
          <Input
            label="제목"
            placeholder="대여할 물건의 제목을 입력하세요"
            value={form.title}
            onChangeText={(text) =>
              setForm((prev) => ({ ...prev, title: text }))
            }
            maxLength={50}
            required
          />
        </View>

        {/* 제품명 */}
        <View style={styles.section}>
          <Input
            label="제품명"
            placeholder="대여할 물건의 제품명을 입력하세요"
            value={form.name}
            onChangeText={(text) =>
              setForm((prev) => ({ ...prev, name: text }))
            }
            maxLength={50}
            required
          />
        </View>

        {/* 일일 대여료 */}
        <View style={styles.section}>
          <Input
            label="일일 대여료"
            placeholder="0"
            value={form.dailyRentAmount}
            onChangeText={handleDailyRentAmountChange}
            keyboardType="numeric"
            variant="price"
            suffix="원/일"
            required
          />
        </View>

        {/* 손해배상금 */}
        <View style={styles.section}>
          <Input
            label="손해배상금"
            placeholder="0"
            value={form.damageCompAmount}
            onChangeText={handleDamageCompAmountChange}
            keyboardType="numeric"
            variant="price"
            suffix="원"
            required
          />
        </View>

        {/* 연체료 */}
        <View style={styles.section}>
          <Input
            label="연체료"
            placeholder="0"
            value={form.lateFeeAmt}
            onChangeText={handleLateFeeAmtChange}
            keyboardType="numeric"
            variant="price"
            suffix="원/일"
            required
          />
        </View>

        {/* 최대 대여 가능 일수 */}
        <View style={styles.section}>
          <Input
            label="최대 대여 가능 일수"
            placeholder="7"
            value={form.maxRentalDays}
            onChangeText={(text) =>
              setForm((prev) => ({ ...prev, maxRentalDays: text }))
            }
            keyboardType="numeric"
            suffix="일"
            required
          />
        </View>

        {/* 설명 */}
        <View style={styles.section}>
          <Input
            label="상세 설명"
            placeholder="대여할 물건에 대한 자세한 설명을 입력하세요"
            value={form.description}
            onChangeText={(text) =>
              setForm((prev) => ({ ...prev, description: text }))
            }
            multiline
            height={120}
          />
        </View>

        {/* 위치 정보 */}
        <View style={styles.section}>
          <Text variant="body" weight="semibold" style={styles.sectionTitle}>
            위치 정보
          </Text>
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
          </View>
          <Text variant="caption" color="secondary" style={styles.locationHint}>
            현재 위치가 자동으로 설정됩니다. 새로고침 버튼으로 위치를 다시
            가져올 수 있습니다.
          </Text>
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
  form: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  categoryContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  categoryButton: {
    borderRadius: 20,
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
  locationHint: {
    marginTop: 8,
    lineHeight: 16,
  },
});
