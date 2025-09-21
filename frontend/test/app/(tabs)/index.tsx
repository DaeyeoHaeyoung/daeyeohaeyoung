import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  RefreshControl,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MapPin, Clock, Eye } from 'lucide-react-native';
import * as Location from 'expo-location';
import Colors from '@/constants/Theme';
import AppText from '@/components/AppText';
import Header from '@/components/Header';

const Text = AppText;

interface RentalPost {
  id: string;
  title: string;
  price: string;
  period: string;
  location: string;
  distance: string;
  image: string;
  views: number;
  timeAgo: string;
  userId: string;
}

const SAMPLE_POSTS: RentalPost[] = [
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
  const [posts, setPosts] = useState<RentalPost[]>(SAMPLE_POSTS);
  const [refreshing, setRefreshing] = useState(false);
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null
  );
  const [address, setAddress] = useState<string>('위치 확인 중...');
  const [isLoadingLocation, setIsLoadingLocation] = useState(true);
  const router = useRouter();

  useEffect(() => {
    getLocation();
  }, []);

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
        timeout: 10000,
        maximumAge: 300000, // 5분
      });

      console.log('📍 [GPS] 위치 정보 획득:', {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy,
      });

      setLocation(location);

      // 주소로 변환
      console.log('🏠 [GPS] 주소 변환 시작');
      const addresses = await Location.reverseGeocodeAsync(
        {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        },
        {
          useGoogleMaps: false, // Google Maps 대신 기본 지오코딩 사용
        }
      );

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

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setIsLoadingLocation(true);

    // 위치 정보 새로고침
    getLocation().finally(() => {
      // 실제 API 호출 시뮬레이션
      setTimeout(() => {
        setRefreshing(false);
      }, 1000);
    });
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
            </View>
          </View>
        }
      />

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {posts.map((post) => (
          <TouchableOpacity
            key={post.id}
            style={styles.postCard}
            onPress={() => handlePostPress(post.id)}
          >
            <Image source={{ uri: post.image }} style={styles.postImage} />
            <View style={styles.postContent}>
              <Text
                variant="body"
                weight="semibold"
                style={styles.postTitle}
                numberOfLines={2}
              >
                {post.title}
              </Text>
              <View style={styles.postInfo}>
                <Text
                  variant="body"
                  weight="semibold"
                  color="brand"
                  style={styles.price}
                >
                  {post.price}
                </Text>
                <Text variant="label" color="secondary" style={styles.period}>
                  • {post.period}
                </Text>
              </View>
              <View style={styles.postMeta}>
                <View style={styles.locationInfo}>
                  <Text
                    variant="label"
                    color="secondary"
                    style={styles.locationText}
                  >
                    {post.location}
                  </Text>
                  <Text
                    variant="caption"
                    color="tertiary"
                    style={styles.distance}
                  >
                    {' '}
                    • {post.distance}
                  </Text>
                </View>
                <View style={styles.postStats}>
                  <View style={styles.viewCount}>
                    <Eye size={12} color="#6B7280" />
                    <Text
                      variant="caption"
                      color="secondary"
                      style={styles.viewText}
                    >
                      {post.views}
                    </Text>
                  </View>
                  <Text
                    variant="caption"
                    color="tertiary"
                    style={styles.timeAgo}
                  >
                    {' '}
                    • {post.timeAgo}
                  </Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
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
  scrollView: {
    flex: 1,
  },
  postCard: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  postImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 12,
  },
  postContent: {
    flex: 1,
  },
  postTitle: {
    lineHeight: 22,
    marginBottom: 4,
  },
  postInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  price: {},
  period: {
    marginLeft: 4,
  },
  postMeta: {
    justifyContent: 'space-between',
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  distance: {},
  postStats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewCount: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewText: {
    marginLeft: 2,
  },
  timeAgo: {},
});
