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

const SAMPLE_POSTS: RentalPost[] = [
  // 샘플 데이터는 사용하지 않음
  {
    id: '1',
    title: '캠핑 텐트 대여해드립니다 (4인용)',
    price: '15,000원/일',
    period: '1일~7일',
    location: '대전시 유성구 덕명동',
    distance: '0.3km',
    image:
      'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 23,
    timeAgo: '5분 전',
    userId: 'user1',
  },
  {
    id: '2',
    title: '전동드릴 대여 (보쉬 18V)',
    price: '8,000원/일',
    period: '1일~3일',
    location: '대전시 유성구 덕명동',
    distance: '0.2km',
    image:
      'https://images.pexels.com/photos/162553/keys-workshop-mechanic-tools-162553.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 15,
    timeAgo: '1시간 전',
    userId: 'user2',
  },
  {
    id: '3',
    title: '스위치 게임기 + 게임 2개',
    price: '12,000원/일',
    period: '1일~5일',
    location: '대전시 유성구 덕명동',
    distance: '0.4km',
    image:
      'https://images.pexels.com/photos/735911/pexels-photo-735911.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 42,
    timeAgo: '3시간 전',
    userId: 'user3',
  },
  {
    id: '4',
    title: '빔 프로젝터 대여 (풀HD)',
    price: '20,000원/일',
    period: '1일~14일',
    location: '대전시 유성구 덕명동',
    distance: '0.7km',
    image:
      'https://images.pexels.com/photos/274937/pexels-photo-274937.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 31,
    timeAgo: '5시간 전',
    userId: 'user4',
  },
  {
    id: '5',
    title: '자전거 대여 (MTB)',
    price: '10,000원/일',
    period: '1일~7일',
    location: '대전시 유성구 덕명동',
    distance: '0.5km',
    image:
      'https://images.pexels.com/photos/100582/pexels-photo-100582.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 18,
    timeAgo: '2시간 전',
    userId: 'user5',
  },
  {
    id: '6',
    title: '카메라 렌즈 대여 (50mm)',
    price: '25,000원/일',
    period: '1일~3일',
    location: '대전시 유성구 덕명동',
    distance: '0.6km',
    image:
      'https://images.pexels.com/photos/1203803/pexels-photo-1203803.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 27,
    timeAgo: '4시간 전',
    userId: 'user6',
  },
  {
    id: '7',
    title: '노트북 대여 (맥북 프로)',
    price: '30,000원/일',
    period: '1일~7일',
    location: '대전시 유성구 덕명동',
    distance: '0.8km',
    image:
      'https://images.pexels.com/photos/18105/pexels-photo.jpg?auto=compress&cs=tinysrgb&w=400',
    views: 35,
    timeAgo: '6시간 전',
    userId: 'user7',
  },
  {
    id: '8',
    title: '테이블 대여 (접이식)',
    price: '5,000원/일',
    period: '1일~14일',
    location: '대전시 유성구 덕명동',
    distance: '0.1km',
    image:
      'https://images.pexels.com/photos/271816/pexels-photo-271816.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 12,
    timeAgo: '30분 전',
    userId: 'user8',
  },
  {
    id: '9',
    title: '의자 4개 대여',
    price: '8,000원/일',
    period: '1일~7일',
    location: '대전시 유성구 덕명동',
    distance: '0.3km',
    image:
      'https://images.pexels.com/photos/271816/pexels-photo-271816.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 9,
    timeAgo: '1시간 전',
    userId: 'user9',
  },
  {
    id: '10',
    title: '스피커 대여 (블루투스)',
    price: '12,000원/일',
    period: '1일~5일',
    location: '대전시 유성구 덕명동',
    distance: '0.4km',
    image:
      'https://images.pexels.com/photos/344102/pexels-photo-344102.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 21,
    timeAgo: '2시간 전',
    userId: 'user10',
  },
  {
    id: '11',
    title: '텐트 대여 (2인용)',
    price: '10,000원/일',
    period: '1일~7일',
    location: '대전시 유성구 덕명동',
    distance: '0.5km',
    image:
      'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 16,
    timeAgo: '3시간 전',
    userId: 'user11',
  },
  {
    id: '12',
    title: '전기톱 대여',
    price: '15,000원/일',
    period: '1일~3일',
    location: '대전시 유성구 덕명동',
    distance: '0.7km',
    image:
      'https://images.pexels.com/photos/162553/keys-workshop-mechanic-tools-162553.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 8,
    timeAgo: '4시간 전',
    userId: 'user12',
  },
  {
    id: '13',
    title: 'PS5 게임기 대여',
    price: '18,000원/일',
    period: '1일~7일',
    location: '대전시 유성구 덕명동',
    distance: '0.6km',
    image:
      'https://images.pexels.com/photos/735911/pexels-photo-735911.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 45,
    timeAgo: '5시간 전',
    userId: 'user13',
  },
  {
    id: '14',
    title: '모니터 대여 (27인치)',
    price: '15,000원/일',
    period: '1일~14일',
    location: '대전시 유성구 덕명동',
    distance: '0.2km',
    image:
      'https://images.pexels.com/photos/18105/pexels-photo.jpg?auto=compress&cs=tinysrgb&w=400',
    views: 19,
    timeAgo: '1시간 전',
    userId: 'user14',
  },
  {
    id: '15',
    title: '키보드 마우스 세트',
    price: '5,000원/일',
    period: '1일~30일',
    location: '대전시 유성구 덕명동',
    distance: '0.3km',
    image:
      'https://images.pexels.com/photos/18105/pexels-photo.jpg?auto=compress&cs=tinysrgb&w=400',
    views: 7,
    timeAgo: '2시간 전',
    userId: 'user15',
  },
  {
    id: '16',
    title: '의자 1개 대여 (게이밍)',
    price: '8,000원/일',
    period: '1일~7일',
    location: '대전시 유성구 덕명동',
    distance: '0.4km',
    image:
      'https://images.pexels.com/photos/271816/pexels-photo-271816.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 14,
    timeAgo: '3시간 전',
    userId: 'user16',
  },
  {
    id: '17',
    title: '태블릿 대여 (아이패드)',
    price: '20,000원/일',
    period: '1일~7일',
    location: '대전시 유성구 덕명동',
    distance: '0.8km',
    image:
      'https://images.pexels.com/photos/18105/pexels-photo.jpg?auto=compress&cs=tinysrgb&w=400',
    views: 32,
    timeAgo: '6시간 전',
    userId: 'user17',
  },
  {
    id: '18',
    title: '헤드폰 대여 (소니)',
    price: '10,000원/일',
    period: '1일~5일',
    location: '대전시 유성구 덕명동',
    distance: '0.5km',
    image:
      'https://images.pexels.com/photos/3394650/pexels-photo-3394650.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 11,
    timeAgo: '4시간 전',
    userId: 'user18',
  },
  {
    id: '19',
    title: '마이크 대여 (USB)',
    price: '8,000원/일',
    period: '1일~7일',
    location: '대전시 유성구 덕명동',
    distance: '0.6km',
    image:
      'https://images.pexels.com/photos/257904/pexels-photo-257904.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 6,
    timeAgo: '2시간 전',
    userId: 'user19',
  },
  {
    id: '20',
    title: '책상 대여 (1.2m)',
    price: '12,000원/일',
    period: '1일~14일',
    location: '대전시 유성구 덕명동',
    distance: '0.7km',
    image:
      'https://images.pexels.com/photos/271816/pexels-photo-271816.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 13,
    timeAgo: '5시간 전',
    userId: 'user20',
  },
];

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

  // 🔐 로그인 상태일 때 키 존재 확인 및 백그라운드 생성 (중복 실행 방지)
  useEffect(() => {
    if (accessToken && !keyCheckCompleted && !isGeneratingKeys) {
      console.log('🔍 [HOME] 키 확인 시작 조건 만족 - 실행');
      checkAndGenerateKeys();
    } else {
      console.log('🔍 [HOME] 키 확인 조건 미충족:', {
        hasAccessToken: !!accessToken,
        keyCheckCompleted,
        isGeneratingKeys,
      });
    }
  }, [accessToken, keyCheckCompleted, isGeneratingKeys]);

  // 🔑 키 존재 확인 및 완전 백그라운드 생성 함수
  const checkAndGenerateKeys = async () => {
    try {
      console.log('🔐 [HOME] 전자서명 키 존재 확인 시작');
      setKeyCheckCompleted(false); // 확인 시작

      // 기존 키 확인
      const existingKeyId = await getKeyId();
      const existingPrivateKey = await getPrivateKey();

      if (existingKeyId && existingPrivateKey) {
        console.log('✅ [HOME] 기존 키쌍 발견 - 키 생성 불필요');
        setKeyCheckCompleted(true);
        return;
      }

      console.log('🔑 [HOME] 키쌍이 없음 - 완전 백그라운드 생성 시작');
      setIsGeneratingKeys(true);

      // 🚀 완전한 백그라운드 처리: UI와 분리된 비동기 실행
      generateKeysInBackground();
    } catch (error) {
      console.error('❌ [HOME] 키 확인 실패:', error);
      setIsGeneratingKeys(false);
      setKeyCheckCompleted(true);
    }
  };

  // 🔧 완전 백그라운드 키 생성 (UI 블로킹 없음)
  const generateKeysInBackground = () => {
    // 즉시 리턴하여 UI 블로킹 방지
    Promise.resolve().then(async () => {
      try {
        console.log('🔧 [HOME] 백그라운드 키쌍 생성 시작');

        // 청크 단위로 나누어 처리하여 UI 반응성 유지
        await new Promise((resolve) => setTimeout(resolve, 100)); // UI 렌더링 우선권 제공

        const keyPair = await generateKeyPairWithYield();

        console.log('📤 [HOME] 공개키 서버 등록 시작');
        await new Promise((resolve) => setTimeout(resolve, 50)); // UI 반응성 유지

        const response = await registerPublicKey({
          algorithm: 'RSA-PSS-2048/SHA-256',
          publicKeyPem: keyPair.publicKey,
        });

        console.log('💾 [HOME] 키쌍 로컬 저장 시작');
        await storePrivateKey(keyPair.privateKey);

        // API 응답 구조 확인 및 키 ID 추출
        console.log('🔍 [HOME] API 응답 구조 확인:', response);
        const kid = response.data?.kid || response.kid;
        console.log('🔑 [HOME] 추출된 키 ID:', kid);

        await storeKeyId(kid);

        console.log('✅ [HOME] 백그라운드 키쌍 생성/등록 완료');
      } catch (error) {
        console.error('❌ [HOME] 백그라운드 키 생성 실패:', error);
      } finally {
        setIsGeneratingKeys(false);
        setKeyCheckCompleted(true);
      }
    });
  };

  // 🔄 UI 반응성을 위한 yield가 포함된 키 생성
  const generateKeyPairWithYield = async () => {
    return new Promise(async (resolve, reject) => {
      try {
        // 작업을 작은 청크로 나누어 UI 스레드에 제어권 양보
        const chunkWork = async (work: () => Promise<any>, delay = 10) => {
          await new Promise((resolveChunk) => setTimeout(resolveChunk, delay));
          return await work();
        };

        console.log('🔧 [BACKGROUND] 청크 단위 키 생성 시작');

        const keyPair = await chunkWork(() => generateKeyPair());

        console.log('✅ [BACKGROUND] 청크 단위 키 생성 완료');
        resolve(keyPair);
      } catch (error) {
        reject(error);
      }
    });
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
                    🔐 키 생성 중...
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
