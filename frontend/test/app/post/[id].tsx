import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  Dimensions,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  MapPin,
  Clock,
  MessageCircle,
  Share,
  MoreVertical,
} from 'lucide-react-native';
import * as Location from 'expo-location';
import { useUser } from '@/stores/userStore';
import { useChat } from '@/stores/chatStore';
import Colors from '@/constants/Theme';
import Header from '@/components/Header';
import Button from '@/components/Button';
import AppText from '@/components/AppText';
import ProfileSection from '@/components/ProfileSection';
import { getItem, ItemResponse, updateItem, deleteItem } from '@/api/itemApi';
import { createChatRoom, getChatRooms } from '@/api/chatApi';
import { getTimeAgo } from '@/utils/timeUtils';

const Text = AppText;

const { width } = Dimensions.get('window');

// 아이템 상태 관련 유틸리티 함수들
const getStatusText = (status: string) => {
  switch (status) {
    case 'AVAILABLE':
      return '대여가능';
    case 'RENTED':
      return '대여중';
    case 'HIDDEN':
      return '숨김';
    case 'DELETED':
      return '삭제됨';
    default:
      return '알 수 없음';
  }
};

const getStatusBadgeStyle = (status: string) => {
  switch (status) {
    case 'AVAILABLE':
      return { backgroundColor: '#DCFCE7' }; // green-100
    case 'RENTED':
      return { backgroundColor: '#FEF3C7' }; // yellow-100
    case 'HIDDEN':
      return { backgroundColor: '#F3F4F6' }; // gray-100
    case 'DELETED':
      return { backgroundColor: '#FEE2E2' }; // red-100
    default:
      return { backgroundColor: '#F3F4F6' }; // gray-100
  }
};

const getStatusTextStyle = (status: string) => {
  switch (status) {
    case 'AVAILABLE':
      return { color: '#166534' }; // green-800
    case 'RENTED':
      return { color: '#92400E' }; // yellow-800
    case 'HIDDEN':
      return { color: '#374151' }; // gray-700
    case 'DELETED':
      return { color: '#991B1B' }; // red-800
    default:
      return { color: '#374151' }; // gray-700
  }
};

interface RentalPost {
  id: string;
  title: string;
  price: string;
  period: string;
  location: string;
  distance: string;
  images: string[];
  timeAgo: string;
  description: string;
  owner: {
    id: string;
    name: string;
    profileImage: string;
    rating: number;
    reviewCount: number;
  };
}

const SAMPLE_POST: RentalPost = {
  id: '1',
  title: '캠핑 텐트 대여해드립니다 (4인용)',
  price: '15,000원/일',
  period: '1일~7일',
  location: '대전시 유성구 덕명동',
  distance: '0.3km',
  images: [
    'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/2398220/pexels-photo-2398220.jpeg?auto=compress&cs=tinysrgb&w=800',
    'https://images.pexels.com/photos/2662816/pexels-photo-2662816.jpeg?auto=compress&cs=tinysrgb&w=800',
  ],
  timeAgo: '5분 전',
  description: `4인용 캠핑 텐트 대여해드립니다.

🏕️ 제품 정보
- 브랜드: 코베아
- 크기: 4인용 (240x210x130cm)
- 무게: 약 3.2kg
- 방수 기능: 완벽 방수

📋 대여 조건
- 최소 1일부터 최대 7일까지
- 픽업/반납: 유성구 덕명동
- 보증금: 50,000원 (반납 시 환불)

✅ 포함 사항
- 텐트 본체
- 팩 (못)
- 가이라인
- 수납 가방

❌ 주의사항
- 흡연 금지
- 애완동물 동반 불가
- 파손 시 수리비 별도

깨끗하게 관리하고 있으니 안심하고 사용하세요!`,
  owner: {
    id: 'owner_kimcheolsu',
    name: '김철수',
    profileImage:
      'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=200',
    rating: 4.8,
    reviewCount: 24,
  },
};

export default function PostDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { currentUser } = useUser();
  const { addChatRoom } = useChat();
  const insets = useSafeAreaInsets();
  const [post, setPost] = useState<RentalPost>(SAMPLE_POST);
  const [item, setItem] = useState<ItemResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showMenu, setShowMenu] = useState(false);
  const [locationAddress, setLocationAddress] =
    useState<string>('위치 확인 중...');

  useEffect(() => {
    if (id && typeof id === 'string') {
      fetchItem(parseInt(id));
    }
  }, [id]);

  const convertLocationToAddress = async (
    lat: number,
    lng: number
  ): Promise<string> => {
    try {
      console.log('🏠 [POST DETAIL] 주소 변환 시작:', { lat, lng });
      const addresses = await Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lng,
      });

      if (addresses.length > 0) {
        const addr = addresses[0];
        const addressParts = [];

        if (addr.city) addressParts.push(addr.city);
        if (addr.district) addressParts.push(addr.district);
        if (addr.subregion) addressParts.push(addr.subregion); // 동/읍/면 정보
        if (addr.street) addressParts.push(addr.street);

        const formattedAddress =
          addressParts.length > 0 ? addressParts.join(' ') : '주소 정보 없음';

        console.log('🏠 [POST DETAIL] 주소 변환 완료:', formattedAddress);
        return formattedAddress;
      } else {
        console.log('⚠️ [POST DETAIL] 주소 변환 결과 없음');
        return '주소 정보 없음';
      }
    } catch (error) {
      console.error('❌ [POST DETAIL] 주소 변환 실패:', error);
      return '주소 정보를 가져올 수 없습니다';
    }
  };

  const fetchItem = async (itemId: number) => {
    setLoading(true);
    setError(null);
    try {
      const itemData = await getItem(itemId);
      setItem(itemData);

      // 위치 정보를 주소로 변환
      const address = await convertLocationToAddress(
        itemData.location.lat,
        itemData.location.lng
      );
      setLocationAddress(address);

      // ItemResponse를 RentalPost 형식으로 변환
      const convertedPost: RentalPost = {
        id: itemData.id.toString(),
        title: itemData.title,
        price: `${itemData.dailyRentAmount.toLocaleString()}원/일`,
        period: `${itemData.maxRentalDays}일 대여 가능`, // API에서 받은 maxRentalDays 사용
        location: address, // 실제 변환된 주소 사용
        distance: '', // distance 삭제
        images: itemData.imageUrl
          ? [itemData.imageUrl]
          : [
              'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=800',
            ],
        timeAgo: getTimeAgo(itemData.createdAt), // 실제 시간 계산
        description: itemData.description || '상세 설명이 없습니다.',
        // category 제거됨
        owner: {
          id: itemData.ownerId.toString(),
          name: itemData.ownerName || `사용자 ${itemData.ownerId}`, // API에서 받은 ownerName 사용
          profileImage:
            'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=200',
          rating: itemData.ownerReliabilityTemp
            ? Number(itemData.ownerReliabilityTemp)
            : 36.5, // API에서 받은 ownerReliabilityTemp 사용
          reviewCount: 10, // 기본값
        },
      };

      setPost(convertedPost);
    } catch (error) {
      console.error('❌ [POST DETAIL] 아이템 조회 실패:', error);
      setError(error instanceof Error ? error.message : '아이템 조회 실패');
    } finally {
      setLoading(false);
    }
  };

  const handleChat = async () => {
    if (!item) {
      Alert.alert('오류', '아이템 정보를 불러오는 중입니다.');
      return;
    }

    // 모든 사용자가 채팅을 보낼 수 있도록 제한 제거
    Alert.alert('채팅하기', '채팅을 시작하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '채팅하기',
        onPress: async () => {
          try {
            console.log('📝 [POST DETAIL] 채팅방 확인 시작');

            // 1. 먼저 기존 채팅방이 있는지 확인
            const existingChatRooms = await getChatRooms(item.id);
            console.log(
              '🔍 [POST DETAIL] 기존 채팅방 조회 결과:',
              existingChatRooms
            );

            let chatRoomId: number;

            if (existingChatRooms && existingChatRooms.length > 0) {
              // 기존 채팅방이 있으면 첫 번째 채팅방 사용
              chatRoomId = existingChatRooms[0].chatRoomId;
              console.log('✅ [POST DETAIL] 기존 채팅방 사용:', chatRoomId);
            } else {
              // 기존 채팅방이 없으면 새로 생성
              console.log('🆕 [POST DETAIL] 새 채팅방 생성 시도');
              await createChatRoom(item.id, item.ownerId, {
                name: `${item.title} 채팅방`,
              });

              // 생성 후 다시 조회하여 실제 채팅방 ID 획득
              const newChatRooms = await getChatRooms(item.id);
              if (newChatRooms && newChatRooms.length > 0) {
                chatRoomId = newChatRooms[0].chatRoomId;
                console.log(
                  '✅ [POST DETAIL] 새 채팅방 생성 완료:',
                  chatRoomId
                );
              } else {
                throw new Error('채팅방 생성 후 조회 실패');
              }
            }

            // 2. 실제 채팅방 ID로 이동
            router.push({
              pathname: `/chat-room/[id]`,
              params: {
                id: chatRoomId.toString(), // 실제 채팅방 ID 사용
                postId: item.id.toString(),
                ownerId: item.ownerId.toString(),
                ownerName: '사용자', // 실제로는 사용자 정보 API에서 가져와야 함
                ownerAvatar: '',
                itemTitle: item.title,
                itemImage: item.imageUrl || '',
              },
            });
          } catch (error) {
            console.error('❌ [POST DETAIL] 채팅방 처리 실패:', error);
            Alert.alert('오류', '채팅방을 불러오는데 실패했습니다.');
          }
        },
      },
    ]);
  };

  const handleShare = () => {
    Alert.alert('공유하기', '이 게시물을 공유하시겠습니까?');
  };

  // 현재 사용자가 게시글 작성자인지 확인
  const isOwner = item && currentUser && item.ownerId === currentUser.id;

  const handleMenuToggle = () => {
    setShowMenu(!showMenu);
  };

  const handleEdit = () => {
    setShowMenu(false);
    if (!item) return;

    // 수정 화면으로 이동하면서 현재 아이템 데이터 전달
    router.push({
      pathname: '/(tabs)/write',
      params: {
        mode: 'edit',
        itemId: item.id.toString(),
        // 현재 아이템 데이터를 JSON으로 직렬화해서 전달
        itemData: JSON.stringify({
          title: item.title,
          name: item.name,
          description: item.description,
          dailyRentAmount: item.dailyRentAmount,
          damageCompAmount: item.damageCompAmount,
          lateFeeAmt: item.lateFeeAmt,
          maxRentalDays: item.maxRentalDays,
          location: item.location,
          imageUrl: item.imageUrl,
          status: item.status,
        }),
      },
    });
  };

  const handleDelete = () => {
    setShowMenu(false);
    if (!item) return;

    Alert.alert('게시글 삭제', '정말로 이 게시글을 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteItem(item.id);
            Alert.alert('완료', '게시글이 삭제되었습니다.', [
              {
                text: '확인',
                onPress: () => router.back(),
              },
            ]);
          } catch (error) {
            console.error('게시글 삭제 실패:', error);
            Alert.alert('오류', '게시글 삭제에 실패했습니다.');
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Header showBack />
        <View style={styles.loadingContainer}>
          <Text>게시글을 불러오는 중...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Header showBack />
        <View style={styles.errorContainer}>
          <Text color="error">{error}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header
        right={
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={handleShare} style={styles.headerButton}>
              <Share size={20} color="#111827" />
            </TouchableOpacity>
            {isOwner && (
              <View style={styles.menuContainer}>
                <TouchableOpacity
                  onPress={handleMenuToggle}
                  style={styles.headerButton}
                >
                  <MoreVertical size={20} color="#111827" />
                </TouchableOpacity>
                {showMenu && (
                  <View style={styles.menuDropdown}>
                    <TouchableOpacity
                      onPress={handleEdit}
                      style={styles.menuItem}
                    >
                      <Text style={styles.menuText}>수정</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={handleDelete}
                      style={[styles.menuItem, styles.lastMenuItem]}
                    >
                      <Text style={[styles.menuText, styles.deleteText]}>
                        삭제
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
          </View>
        }
        showBack
      />

      <ScrollView style={styles.content}>
        {/* 이미지 갤러리 */}
        <View style={styles.imageContainer}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => {
              const index = Math.round(
                event.nativeEvent.contentOffset.x / width
              );
              setCurrentImageIndex(index);
            }}
          >
            {post.images.map((image, index) => (
              <Image key={index} source={{ uri: image }} style={styles.image} />
            ))}
          </ScrollView>

          {/* 이미지 인디케이터 */}
          <View style={styles.imageIndicator}>
            <Text style={styles.imageCount}>
              {currentImageIndex + 1} / {post.images.length}
            </Text>
          </View>
        </View>

        {/* 게시물 정보 */}
        <View style={styles.postInfo}>
          <View style={styles.postHeader}>
            <View style={styles.statusContainer}>
              {item && item.status !== 'AVAILABLE' && (
                <View
                  style={[styles.statusBadge, getStatusBadgeStyle(item.status)]}
                >
                  <Text
                    style={[styles.statusText, getStatusTextStyle(item.status)]}
                  >
                    {getStatusText(item.status)}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.postMeta}>
              <Text style={styles.timeAgo}>{post.timeAgo}</Text>
            </View>
          </View>

          <Text style={styles.title}>{post.title}</Text>

          <View style={styles.priceInfo}>
            <Text style={styles.price}>{post.price}</Text>
            <Text style={styles.period}> • {post.period}</Text>
          </View>

          <View style={styles.locationInfo}>
            <MapPin size={14} color="#6B7280" />
            <Text style={styles.location}>{post.location}</Text>
            {post.distance && (
              <Text style={styles.distance}> • {post.distance}</Text>
            )}
          </View>

          {/* 연체료 및 손해배상금 정보 */}
          {item && (
            <View style={styles.feeInfo}>
              <View style={styles.feeItem}>
                <Text style={styles.feeLabel}>연체료</Text>
                <Text style={styles.feeValue}>
                  {item.lateFeeAmt.toLocaleString()}원/일
                </Text>
              </View>
              <View style={styles.feeItem}>
                <Text style={styles.feeLabel}>손해배상금</Text>
                <Text style={styles.feeValue}>
                  {item.damageCompAmount.toLocaleString()}원
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* 설명 */}
        <View style={styles.descriptionSection}>
          <Text style={styles.sectionTitle}>상세 설명</Text>
          <Text style={styles.description}>{post.description}</Text>
        </View>

        {/* 대여자 정보 */}
        <View style={styles.ownerSection}>
          <Text style={styles.sectionTitle}>대여자 정보</Text>
          {item && (
            <View style={styles.ownerInfo}>
              <Image
                source={{
                  uri: 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=200',
                }}
                style={styles.ownerProfileImage}
              />
              <View style={styles.ownerDetails}>
                <Text style={styles.ownerName}>
                  {item.ownerName || `사용자 ${item.ownerId}`}
                </Text>
                <Text style={styles.ownerJoinDate}>
                  {new Date(item.createdAt || '')
                    .toLocaleDateString('ko-KR', {
                      year: 'numeric',
                      month: '2-digit',
                    })
                    .replace(/\//g, '.')}{' '}
                  가입
                </Text>

                {/* 온도계 형식 신뢰도 */}
                <View style={styles.temperatureContainer}>
                  <Text style={styles.temperatureLabel}>신뢰도</Text>
                  <View style={styles.temperatureBar}>
                    <View
                      style={[
                        styles.temperatureFill,
                        {
                          width: `${Math.min(
                            100,
                            Math.max(
                              0,
                              item.ownerReliabilityTemp
                                ? Number(item.ownerReliabilityTemp)
                                : 36.5
                            )
                          )}%`,
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.temperatureValue}>
                    {item.ownerReliabilityTemp
                      ? Number(item.ownerReliabilityTemp).toFixed(1)
                      : '36.5'}
                    °C
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* 하단 액션 바 */}
      <View style={styles.bottomBar}>
        <View style={styles.priceContainer}>
          <Text style={styles.bottomPrice}>{post.price}</Text>
          <Text style={styles.bottomPeriod}>{post.period}</Text>
        </View>
        <Button
          title="채팅하기"
          onPress={handleChat}
          variant="primary"
          size="medium"
          icon={MessageCircle}
          iconSize={20}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  headerActions: {
    flexDirection: 'row',
  },
  headerButton: {
    padding: 8,
    marginLeft: 8,
  },
  menuContainer: {
    position: 'relative',
  },
  menuDropdown: {
    position: 'absolute',
    top: 40,
    right: 0,
    backgroundColor: 'white',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    minWidth: 100,
    zIndex: 1000,
  },
  menuItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  menuText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  deleteText: {
    color: '#EF4444',
  },
  lastMenuItem: {
    borderBottomWidth: 0,
  },
  content: {
    flex: 1,
  },
  imageContainer: {
    position: 'relative',
  },
  image: {
    width: width,
    height: 300,
    resizeMode: 'cover',
  },
  imageIndicator: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  imageCount: {
    color: 'white',
    fontSize: 12,
    fontWeight: '500',
  },
  postInfo: {
    padding: 16,
    borderBottomWidth: 8,
    borderBottomColor: '#F3F4F6',
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  postMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeAgo: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 28,
    marginBottom: 12,
  },
  priceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  price: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.primary,
  },
  period: {
    fontSize: 14,
    color: '#6B7280',
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  location: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
  },
  distance: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  feeInfo: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  feeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  feeLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  feeValue: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
  },
  descriptionSection: {
    padding: 16,
    borderBottomWidth: 8,
    borderBottomColor: '#F3F4F6',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 22,
  },
  ownerSection: {
    padding: 16,
  },
  ownerInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 12,
  },
  ownerProfileImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 12,
  },
  ownerDetails: {
    flex: 1,
  },
  ownerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  ownerJoinDate: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  temperatureContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  temperatureLabel: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
    minWidth: 40,
  },
  temperatureBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
    overflow: 'hidden',
  },
  temperatureFill: {
    height: '100%',
    backgroundColor: '#EF4444',
    borderRadius: 4,
  },
  temperatureValue: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
    minWidth: 50,
    textAlign: 'right',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 20, // 하단 탭 메뉴와의 겹침 방지
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  priceContainer: {
    flex: 1,
  },
  bottomPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
  bottomPeriod: {
    fontSize: 12,
    color: '#6B7280',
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
