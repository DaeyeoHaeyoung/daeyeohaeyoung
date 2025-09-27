import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import * as Location from 'expo-location';
import Colors from '@/constants/Theme';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
import RentalPostCard, {
  RentalPostCardData,
} from '@/components/RentalPostCard';
import { getItem, getItems, ItemResponse } from '@/api/itemApi';
import { useAuth } from '@/stores/authStore';
import {
  generateKeyPair,
  storePrivateKey,
  storeKeyId,
  getKeyId,
  getPrivateKey,
  forceRegenerateKeys,
} from '@/utils/crypto';
import { registerPublicKey } from '@/api/signature';
import { getTimeAgo } from '@/utils/timeUtils';

const Text = AppText;

interface RentalPost extends Omit<RentalPostCardData, 'userId'> {
  userId: string;
}

export default function HomeScreen() {
  const [posts, setPosts] = useState<RentalPost[]>([]);
  const [items, setItems] = useState<ItemResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null
  );
  const [address, setAddress] = useState<string>('위치 확인 중...');
  const [isLoadingLocation, setIsLoadingLocation] = useState(true);
  const [isGeneratingKeys, setIsGeneratingKeys] = useState(false);
  const [keyGenerationProgress, setKeyGenerationProgress] = useState(0);
  const [keyCheckCompleted, setKeyCheckCompleted] = useState(false);

  // 🔄 키 강제 재생성 함수 (개발/테스트용)
  const handleForceRegenerateKeys = async () => {
    try {
      console.log('🔄 [HOME] 키 강제 재생성 버튼 클릭');

      // 키 삭제 및 상태 초기화
      await forceRegenerateKeys();
      setKeyCheckCompleted(false);
      setIsGeneratingKeys(false);

      // 잠시 후 다시 키 생성 시도
      setTimeout(() => {
        checkAndGenerateKeys();
      }, 1000);
    } catch (error) {
      console.error('❌ [HOME] 키 강제 재생성 실패:', error);
    }
  };
  const router = useRouter();
  const { accessToken } = useAuth();

  useEffect(() => {
    getLocation();
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    setError(null);
    try {
      // 전체 아이템 목록을 가져와서 표시
      const itemList = await getItems(undefined, 20); // 20개까지 조회
      setItems(itemList);

      // ItemResponse 배열을 RentalPost 형식으로 변환
      const convertedPosts: RentalPost[] = await Promise.all(
        itemList.map(async (item) => {
          // 각 아이템의 위치를 주소로 변환
          let locationAddress = '위치 정보 없음';
          try {
            const addresses = await Location.reverseGeocodeAsync({
              latitude: item.location.lat,
              longitude: item.location.lng,
            });

            if (addresses.length > 0) {
              const addr = addresses[0];
              const addressParts = [];

              if (addr.city) addressParts.push(addr.city);
              if (addr.district) addressParts.push(addr.district);

              locationAddress =
                addressParts.length > 0
                  ? addressParts.join(' ')
                  : '위치 정보 없음';
            }
          } catch (error) {
            console.error(
              '❌ [HOME] 위치 변환 실패 (아이템 ID:',
              item.id,
              '):',
              error
            );
          }

          return {
            id: item.id.toString(),
            title: item.title,
            price: `${item.dailyRentAmount.toLocaleString()}원/일`,
            period: `${item.maxRentalDays}일 대여 가능`, // API에서 받은 maxRentalDays 사용
            location: locationAddress, // 실제 변환된 주소 사용
            distance: '', // distance 삭제
            image:
              item.imageUrl ||
              'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=400',
            timeAgo: getTimeAgo(item.createdAt), // 실제 시간 계산
            userId: item.ownerId.toString(),
            status: item.status, // API에서 받은 상태 정보
            ownerName: item.ownerName || undefined, // API에서 받은 작성자 이름 (null을 undefined로 변환)
            ownerReliabilityTemp: item.ownerReliabilityTemp
              ? Number(item.ownerReliabilityTemp)
              : undefined, // API에서 받은 작성자 온도
          };
        })
      );

      setPosts(convertedPosts);
      console.log('📝 [HOME] 아이템 목록 조회 성공:', itemList.length, '개');
    } catch (error) {
      console.error('❌ [HOME] 아이템 목록 조회 실패:', error);
      setError(
        error instanceof Error ? error.message : '아이템 목록 조회 실패'
      );
    } finally {
      setLoading(false);
    }
  };

  // 🔐 로그인 상태일 때 키 존재 확인 및 완전 독립적 백그라운드 생성
  useEffect(() => {
    if (accessToken) {
      console.log('🔍 [HOME] 키 확인 시작 - 완전 독립적 실행');
      checkAndGenerateKeysIndependent();
    }
  }, [accessToken]); // keyCheckCompleted 의존성 제거로 완전 독립

  // 🔑 완전 독립적인 키 확인 및 생성 함수 (UI 블로킹 없음)
  const checkAndGenerateKeysIndependent = async () => {
    try {
      console.log('🔐 [HOME] 백그라운드 키 확인 시작 (독립적)');

      // 기존 키 확인 (비동기)
      const existingKeyId = await getKeyId();
      const existingPrivateKey = await getPrivateKey();

      if (existingKeyId && existingPrivateKey) {
        console.log('✅ [HOME] 기존 키쌍 발견 - 앱 사용 가능');
        setKeyCheckCompleted(true);
        setIsGeneratingKeys(false);
        return;
      }

      console.log('🔑 [HOME] 키쌍 없음 - 완전 독립적 백그라운드 생성');
      setIsGeneratingKeys(true);
      setKeyCheckCompleted(true); // UI는 즉시 사용 가능하게!

      // 🚀 완전 독립적 백그라운드 키 생성 (UI와 무관)
      setTimeout(() => {
        processKeyGenerationAsync();
      }, 100); // UI 우선 처리 후 백그라운드에서 조용히 생성
    } catch (error) {
      console.error('❌ [HOME] 키 확인 실패:', error);
      setKeyCheckCompleted(true); // 에러 시에도 앱 사용 허용
      setIsGeneratingKeys(false);
    }
  };

  // 🚀 완전 백그라운드 키 생성 (UI 완전 분리)
  const generateKeysInBackground = () => {
    // 즉시 상태 업데이트 후 완전 비동기 처리
    setKeyCheckCompleted(true); // UI는 즉시 완료 처리

    // 백그라운드에서 완전 독립적으로 키 생성
    setTimeout(() => {
      processKeyGenerationAsync();
    }, 500); // UI 안정화 후 키 생성 시작
  };

  // 🔄 완전 독립적인 키 생성 프로세스
  const processKeyGenerationAsync = async () => {
    try {
      console.log('🚀 [BACKGROUND] RSA-1024 키 생성 시작 (백엔드 지원)');

      // 시작 시간 기록
      const startTime = Date.now();

      // UI와 완전 분리된 키 생성
      const keyPair = await generateKeyPair();

      const generationTime = Date.now() - startTime;
      console.log(
        `✅ [BACKGROUND] 키 생성 완료 (${Math.round(
          generationTime / 1000
        )}초 소요)`
      );

      // 서버 등록도 백그라운드에서
      const response = await registerPublicKey({
        algorithm: 'RSA-PSS-1024/SHA-256',
        publicKeyPem: keyPair.publicKey,
      });
      console.log('📤 [BACKGROUND] 공개키 등록 완료');

      // 로컬 저장
      await storePrivateKey(keyPair.privateKey);
      const kid = response.data?.kid || response.kid;
      await storeKeyId(kid);

      console.log(
        '🎉 [BACKGROUND] 모든 키 작업 완료 - 사용자는 이미 앱 사용 중'
      );
      console.log('✅ [BACKGROUND] 백그라운드 키 생성 및 등록 완료');
      console.log(
        '🎉 [BACKGROUND] 보안키 준비 완료! 이제 모든 기능을 안전하게 사용할 수 있습니다.'
      );
    } catch (error) {
      console.error('❌ [BACKGROUND] 백그라운드 키 생성 실패:', error);
      console.warn(
        '⚠️ [BACKGROUND] 키 생성 실패했지만 앱 사용은 계속 가능합니다.'
      );
      // 백그라운드 실패는 조용히 처리 (사용자 방해 없음)
    } finally {
      setIsGeneratingKeys(false);
    }
  };

  const getLocation = async () => {
    try {
      console.log('📍 [GPS] 위치 권한 요청 시작');
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('❌ [GPS] 위치 권한이 거부됨');
        setAddress('위치 권한이 필요합니다');
        setIsLoadingLocation(false);
        return;
      }

      console.log('✅ [GPS] 위치 권한 허용됨');
      console.log('📍 [GPS] 현재 위치 가져오기 시작');

      let location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      console.log('📍 [GPS] 위치 정보 획득:', {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy,
      });

      setLocation(location);

      // 주소로 변환
      console.log('🏠 [GPS] 주소 변환 시작');
      const addresses = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      if (addresses.length > 0) {
        const addr = addresses[0];
        console.log('🏠 [GPS] 전체 주소 정보:', addr);

        // 동까지 포함한 상세 주소 구성
        let detailedAddress = '';

        // 한국 주소 체계에 맞게 구성
        const parts = [];

        // 시/도 (예: 서울특별시, 경기도)
        if (addr.region) {
          parts.push(addr.region);
        }

        // 시/군/구 (예: 강남구, 수원시)
        if (addr.district) {
          parts.push(addr.district);
        }

        // 동/읍/면 (예: 역삼동, 신사동)
        if (addr.street) {
          parts.push(addr.street);
        }

        // 주소 조합
        if (parts.length > 0) {
          detailedAddress = parts.join(' ');
        } else {
          // fallback: 다른 필드들 확인
          if (addr.subregion) {
            detailedAddress = addr.subregion;
          } else if (addr.city) {
            detailedAddress = addr.city;
          } else {
            detailedAddress = '알 수 없는 지역';
          }
        }

        // 광역시 제거 (서울특별시, 부산광역시 등)
        detailedAddress = detailedAddress
          .replace(/서울특별시\s*/, '')
          .replace(/부산광역시\s*/, '')
          .replace(/대구광역시\s*/, '')
          .replace(/인천광역시\s*/, '')
          .replace(/광주광역시\s*/, '')
          .replace(/대전광역시\s*/, '')
          .replace(/울산광역시\s*/, '')
          .replace(/세종특별자치시\s*/, '')
          .trim();

        console.log('🏠 [GPS] 주소 변환 완료:', detailedAddress);
        setAddress(detailedAddress);
      } else {
        console.log('❌ [GPS] 주소 변환 실패');
        setAddress('위치를 찾을 수 없습니다');
      }

      setIsLoadingLocation(false);
    } catch (error) {
      console.error('❌ [GPS] 위치 가져오기 실패:', error);
      setAddress('위치를 가져올 수 없습니다');
      setIsLoadingLocation(false);
    }
  };

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    setIsLoadingLocation(true);

    // 위치 정보와 아이템 목록 새로고침
    await Promise.all([fetchItems(), getLocation()]);

    setRefreshing(false);
  }, []);

  const formatNumber = (num: number) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  const handlePostPress = (postId: string) => {
    router.push(`/post/${postId}`);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header
        title={
          <View style={styles.headerContent}>
            <View style={styles.locationContainer}>
              <MapPin size={16} color={Colors.primary} />
              <Text
                variant="subtitle"
                weight="semibold"
                style={styles.locationText}
              >
                {isLoadingLocation ? '위치 확인 중...' : address}
              </Text>
            </View>
            <View style={styles.rangeContainer}>
              <Text variant="label" color="secondary" style={styles.rangeText}>
                1km 이내
              </Text>
              {isGeneratingKeys && (
                <View style={styles.keyGenIndicator}>
                  <Text
                    variant="label"
                    color="primary"
                    style={styles.keyGenText}
                  >
                    🔐 백그라운드 키 생성 중... (~5초)
                  </Text>
                </View>
              )}
              {/* 개발용: 키 재생성 버튼 */}
              {!isGeneratingKeys && (
                <TouchableOpacity
                  style={styles.regenerateButton}
                  onPress={handleForceRegenerateKeys}
                >
                  <Text variant="label" style={styles.regenerateText}>
                    🔄 키 재생성
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        }
      />

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text>아이템을 불러오는 중...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text color="error">{error}</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {posts.map((post) => (
            <RentalPostCard
              key={post.id}
              post={post}
              onPress={() => handlePostPress(post.id)}
            />
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    width: '100%',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  locationText: {
    marginLeft: 4,
  },
  rangeContainer: {
    marginLeft: 'auto',
  },
  rangeText: {
    fontSize: 14,
    color: '#6B7280',
  },
  keyGenIndicator: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: Colors.primary + '20',
    borderRadius: 8,
  },
  keyGenText: {
    fontSize: 12,
    color: Colors.primary,
  },
  regenerateButton: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: '#6B7280' + '20',
    borderRadius: 8,
  },
  regenerateText: {
    fontSize: 12,
    color: '#6B7280',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
});
