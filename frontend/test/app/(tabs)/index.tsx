import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import * as Location from 'expo-location';
import Colors from '@/constants/Theme';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
import RentalPostCard, { RentalPostCardData } from '@/components/RentalPostCard';
import { getItem, ItemResponse } from '@/api/itemApi';

const Text = AppText;

interface RentalPost extends Omit<RentalPostCardData, 'userId'> {
  userId: string;
}

const SAMPLE_POSTS: RentalPost[] = [
  {
    id: '1',
    title: '캠핑 텐트 대여해드립니다 (4인용)',
    price: '15,000원/일',
    period: '1일~7일',
    location: '서울시 강남구',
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
    location: '서울시 강남구',
    distance: '0.8km',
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
    location: '서울시 강남구',
    distance: '0.9km',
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
    location: '서울시 강남구',
    distance: '0.7km',
    image:
      'https://images.pexels.com/photos/274937/pexels-photo-274937.jpeg?auto=compress&cs=tinysrgb&w=400',
    views: 31,
    timeAgo: '5시간 전',
    userId: 'user4',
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
  const router = useRouter();

  useEffect(() => {
    getLocation();
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setLoading(true);
    setError(null);
    try {
      // ID 7번 아이템을 가져와서 표시
      const item7 = await getItem(7);
      setItems([item7]);
      
      // ItemResponse를 RentalPost 형식으로 변환
      const convertedPost: RentalPost = {
        id: item7.id.toString(),
        title: item7.title,
        price: `${item7.dailyRentAmount.toLocaleString()}원/일`,
        period: '1일~7일',
        location: '서울시 강남구',
        distance: '0.3km',
        image: item7.imageUrl || 'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=400',
        views: 0,
        timeAgo: '방금 전',
        userId: item7.ownerId.toString(),
      };
      
      setPosts([convertedPost]);
      console.log('📝 [HOME] 아이템 목록 조회 성공:', [item7]);
    } catch (error) {
      console.error('❌ [HOME] 아이템 목록 조회 실패:', error);
      setError(error instanceof Error ? error.message : '아이템 목록 조회 실패');
    } finally {
      setLoading(false);
    }
  };

  const getLocation = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.log('Permission to access location was denied');
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      setLocation(location);
    } catch (error) {
      console.log('Error getting location:', error);
    }
  };

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await fetchItems();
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
                강남구
              </Text>
            </View>
            <Text variant="label" color="secondary" style={styles.rangeText}>
              1km 이내
            </Text>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    marginLeft: 4,
  },
  rangeText: {
    fontSize: 14,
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
