import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Image,
  Alert,
  Animated,
} from 'react-native';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import { useFocusEffect } from '@react-navigation/native';
import { MessageCircle, Trash2 } from 'lucide-react-native';
import AppText from '@/components/AppText';
import Colors from '@/constants/Theme';
import { useUser } from '@/stores/userStore';
import { useRouter } from 'expo-router';
import { useImageUrl } from '@/hooks/useImageUrl';
import { getAllUserChatRooms, deleteChatRoom } from '@/api/chatApi';
import { getItem } from '@/api/itemApi';
import { getRenterRentals, getSellerInventory } from '@/api/rental';

const Text = AppText;

interface ChatRoomResponse {
  chatRoomId: number;
  chatRoomName: string;
  itemId: number;
  itemImageUrl: string;
  lastMessage: string;
  lastMessageTime: string;
  opponentProfileImageUrl?: string;
  otherUserId: number;
  otherUserName: string;
  unreadCount: number;
  itemStatus?: 'AVAILABLE' | 'RENTED' | 'HIDDEN' | 'DELETED';
  rentalStatus?: 'none' | 'active' | 'returned';
  rentalId?: number | null;
}

interface ChatRoomListProps {
  emptyMessage?: string;
  emptySubMessage?: string;
  refreshEnabled?: boolean;
  swipeToDelete?: boolean;
  onRoomPress?: (roomData: any) => void;
  onDeletePress?: (roomId: string) => void;
}

// 스와이프 가능한 채팅방 아이템 컴포넌트
interface SwipeableChatItemProps {
  chat: ChatRoomResponse;
  onPress: () => void;
  onDelete: () => void;
}

function SwipeableChatItem({
  chat,
  onPress,
  onDelete,
}: SwipeableChatItemProps) {
  const translateX = new Animated.Value(0);
  const [isSwipeOpen, setIsSwipeOpen] = useState(false);

  // 아이템 이미지 URL 발급
  const { imageUrl: itemImageUrl, loading: imageLoading } = useImageUrl(
    chat.itemImageUrl
  );

  const onGestureEvent = Animated.event(
    [{ nativeEvent: { translationX: translateX } }],
    { useNativeDriver: true }
  );

  const onHandlerStateChange = (event: any) => {
    if (event.nativeEvent.state === State.END) {
      const { translationX } = event.nativeEvent;

      if (translationX < -80) {
        // 스와이프 열기
        Animated.timing(translateX, {
          toValue: -80,
          duration: 200,
          useNativeDriver: true,
        }).start();
        setIsSwipeOpen(true);
      } else {
        // 스와이프 닫기
        Animated.timing(translateX, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start();
        setIsSwipeOpen(false);
      }
    }
  };

  const closeSwipe = () => {
    Animated.timing(translateX, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
    setIsSwipeOpen(false);
  };

  return (
    <View style={styles.swipeContainer}>
      {/* 삭제 버튼 (배경) */}
      <View style={styles.deleteBackground}>
        <TouchableOpacity style={styles.deleteButton} onPress={onDelete}>
          <Trash2 size={24} color="#FFFFFF" />
          <Text variant="caption" color="inverse" style={styles.deleteText}>
            삭제
          </Text>
        </TouchableOpacity>
      </View>

      {/* 채팅방 아이템 (전경) */}
      <PanGestureHandler
        onGestureEvent={onGestureEvent}
        onHandlerStateChange={onHandlerStateChange}
      >
        <Animated.View
          style={[styles.chatItemContainer, { transform: [{ translateX }] }]}
        >
          <TouchableOpacity
            style={styles.chatItem}
            onPress={() => {
              if (isSwipeOpen) {
                closeSwipe();
              } else {
                onPress();
              }
            }}
          >
            {/* 겹쳐진 이미지 컨테이너 */}
            <View style={styles.overlappedImageContainer}>
              {/* 물품 이미지 (뒤쪽) */}
              {itemImageUrl ? (
                <Image
                  source={{ uri: itemImageUrl }}
                  style={styles.itemImageLarge}
                />
              ) : (
                <View
                  style={[styles.itemImageLarge, styles.itemImagePlaceholder]}
                >
                  {imageLoading ? (
                    <Text style={styles.itemImagePlaceholderText}>...</Text>
                  ) : (
                    <Text style={styles.itemImagePlaceholderText}>📷</Text>
                  )}
                </View>
              )}

              {/* 상대방 프로필 이미지 (앞쪽, 겹쳐짐) */}
              {chat.opponentProfileImageUrl ? (
                <Image
                  source={{ uri: chat.opponentProfileImageUrl }}
                  style={styles.avatarImageOverlapped}
                />
              ) : (
                <View style={styles.avatarContainerOverlapped}>
                  <Text style={styles.avatarTextSmall}>
                    {chat.otherUserName.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.chatContent}>
              <View style={styles.chatHeader}>
                <View style={styles.chatHeaderLeft}>
                  <Text
                    variant="body"
                    weight="semibold"
                    style={styles.userName}
                  >
                    {chat.otherUserName}
                  </Text>
                  {(() => {
                    console.log(
                      `🏷️ [CHAT] 태그 표시 확인 (채팅방 ${chat.chatRoomId}):`,
                      {
                        rentalStatus: chat.rentalStatus,
                        willShowTag: chat.rentalStatus === 'active',
                        itemStatus: chat.itemStatus,
                      }
                    );
                    return (
                      chat.rentalStatus === 'active' && (
                        <View style={styles.statusTag}>
                          <Text
                            variant="caption"
                            color="inverse"
                            style={styles.statusText}
                          >
                            대여중
                          </Text>
                        </View>
                      )
                    );
                  })()}
                </View>
                <Text
                  variant="caption"
                  color="tertiary"
                  style={styles.timestamp}
                >
                  {new Date(chat.lastMessageTime).toLocaleTimeString('ko-KR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>

              <Text variant="body" style={styles.lastMessage} numberOfLines={1}>
                {chat.lastMessage || '대화를 시작해보세요'}
              </Text>
            </View>

            {/* unreadCount 뱃지 */}
            {chat.unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text
                  variant="caption"
                  color="inverse"
                  weight="semibold"
                  style={styles.unreadText}
                >
                  {chat.unreadCount > 99 ? '99+' : chat.unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </Animated.View>
      </PanGestureHandler>
    </View>
  );
}

export default function ChatRoomList({
  emptyMessage = '아직 채팅이 없어요',
  emptySubMessage = '관심 있는 물건에 문의해보세요',
  refreshEnabled = true,
  swipeToDelete = true,
  onRoomPress,
  onDeletePress,
}: ChatRoomListProps) {
  const [chatRooms, setChatRooms] = useState<ChatRoomResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { currentUser } = useUser();
  const router = useRouter();

  const loadChatRooms = async (showRefreshing = false) => {
    try {
      console.log(
        '💬 [CHAT] 🔄 채팅방 목록 로딩 시작 (새로고침:',
        showRefreshing,
        ')'
      );

      if (showRefreshing) {
        setRefreshing(true);
      } else {
        setIsLoading(true);
      }

      // 실제 API 호출 시도

      const chatRoomsData = await getAllUserChatRooms();

      if (chatRoomsData && Array.isArray(chatRoomsData)) {
        // 최신순으로 정렬 (lastMessageTime 기준)
        const sortedChatRooms = chatRoomsData.sort((a, b) => {
          const timeA = new Date(a.lastMessageTime).getTime();
          const timeB = new Date(b.lastMessageTime).getTime();
          return timeB - timeA; // 내림차순 (최신순)
        });

        // 각 채팅방의 렌탈 상태 조회
        console.log('🔍 [CHAT] 렌탈 상태 조회 시작...');
        const chatRoomsWithRentalStatus = await Promise.all(
          sortedChatRooms.map(async (chat) => {
            try {
              // 아이템 정보 조회
              const itemData = await getItem(chat.itemId);

              // 렌탈 상태 조회 (사용자 역할에 따라)
              let rentalStatus: 'none' | 'active' | 'returned' = 'none';
              let rentalId: number | null = null;

              try {
                console.log(
                  `🔍 [CHAT] 렌탈 상태 조회 (채팅방 ${chat.chatRoomId}):`,
                  {
                    currentUserId: currentUser.id,
                    currentUserIdType: typeof currentUser.id,
                    itemOwnerId: itemData.ownerId,
                    itemOwnerIdType: typeof itemData.ownerId,
                    isOwner: currentUser.id === itemData.ownerId,
                    itemId: chat.itemId,
                    itemStatus: itemData.status,
                  }
                );

                if (currentUser.id === itemData.ownerId) {
                  console.log(`👤 [CHAT] 판매자로 판단 - 판매 이력 조회`);
                  // 판매자인 경우 - 판매 이력에서 ACTIVE 상태 찾기
                  const sellerData = await getSellerInventory();
                  console.log(`📊 [CHAT] 판매자 데이터:`, sellerData);
                  console.log(
                    `📊 [CHAT] active 배열:`,
                    sellerData.data?.active
                  );
                  console.log(
                    `📊 [CHAT] active 배열 길이:`,
                    sellerData.data?.active?.length
                  );

                  const activeRental = sellerData.data?.active?.find(
                    (rental: any) => {
                      console.log(`🔍 [CHAT] 렌탈 비교:`, {
                        rentalItemId: rental.itemId,
                        rentalItemIdType: typeof rental.itemId,
                        chatItemId: chat.itemId,
                        chatItemIdType: typeof chat.itemId,
                        isItemMatch: rental.itemId === chat.itemId,
                        isFullMatch: rental.itemId === chat.itemId,
                      });
                      // active 배열에 있는 렌탈들은 이미 ACTIVE 상태로 간주
                      return rental.itemId === chat.itemId;
                    }
                  );

                  if (activeRental) {
                    rentalStatus = 'active';
                    rentalId = activeRental.rentalId;
                    console.log(
                      `✅ [CHAT] 판매자 ACTIVE 렌탈 발견 (채팅방 ${chat.chatRoomId}):`,
                      activeRental
                    );
                  } else {
                    console.log(
                      `❌ [CHAT] 판매자 ACTIVE 렌탈 없음 (채팅방 ${chat.chatRoomId})`
                    );
                  }
                } else {
                  console.log(`👤 [CHAT] 대여자로 판단 - 대여 이력 조회`);
                  // 대여자인 경우 - 대여 이력에서 ACTIVE 상태 찾기
                  const renterData = await getRenterRentals();
                  console.log(`📊 [CHAT] 대여자 데이터:`, renterData);

                  console.log(
                    `📊 [CHAT] 대여자 ongoing 배열:`,
                    renterData.data?.ongoing
                  );
                  console.log(
                    `📊 [CHAT] 대여자 ongoing 배열 길이:`,
                    renterData.data?.ongoing?.length
                  );

                  const activeRental = renterData.data?.ongoing?.find(
                    (rental: any) => {
                      console.log(`🔍 [CHAT] 대여자 렌탈 비교:`, {
                        rentalItemId: rental.itemId,
                        rentalItemIdType: typeof rental.itemId,
                        chatItemId: chat.itemId,
                        chatItemIdType: typeof chat.itemId,
                        isItemMatch: rental.itemId === chat.itemId,
                        isFullMatch: rental.itemId === chat.itemId,
                      });
                      // active 배열에 있는 렌탈들은 이미 ACTIVE 상태로 간주
                      return rental.itemId === chat.itemId;
                    }
                  );

                  if (activeRental) {
                    rentalStatus = 'active';
                    rentalId = activeRental.rentalId;
                    console.log(
                      `✅ [CHAT] 대여자 ACTIVE 렌탈 발견 (채팅방 ${chat.chatRoomId}):`,
                      activeRental
                    );
                  } else {
                    console.log(
                      `❌ [CHAT] 대여자 ACTIVE 렌탈 없음 (채팅방 ${chat.chatRoomId})`
                    );
                  }
                }
              } catch (rentalError) {
                console.warn(
                  `⚠️ [CHAT] 렌탈 상태 조회 실패 (채팅방 ${chat.chatRoomId}):`,
                  rentalError
                );
              }

              const result = {
                ...chat,
                itemStatus: itemData.status as
                  | 'AVAILABLE'
                  | 'RENTED'
                  | 'HIDDEN'
                  | 'DELETED',
                rentalStatus,
                rentalId,
              };

              console.log(
                `📋 [CHAT] 최종 렌탈 상태 설정 (채팅방 ${chat.chatRoomId}):`,
                {
                  itemStatus: result.itemStatus,
                  rentalStatus: result.rentalStatus,
                  rentalId: result.rentalId,
                  willShowTag: result.rentalStatus === 'active',
                }
              );

              return result;
            } catch (itemError) {
              console.warn(
                `⚠️ [CHAT] 아이템 정보 조회 실패 (채팅방 ${chat.chatRoomId}):`,
                itemError
              );
              return {
                ...chat,
                itemStatus: 'AVAILABLE' as
                  | 'AVAILABLE'
                  | 'RENTED'
                  | 'HIDDEN'
                  | 'DELETED',
                rentalStatus: 'none' as 'none' | 'active' | 'returned',
                rentalId: null,
              };
            }
          })
        );

        console.log(
          '✅ [CHAT] 렌탈 상태 조회 완료:',
          chatRoomsWithRentalStatus.map((chat) => ({
            chatRoomId: chat.chatRoomId,
            itemStatus: chat.itemStatus,
            rentalStatus: chat.rentalStatus,
            rentalId: chat.rentalId,
          }))
        );

        setChatRooms(chatRoomsWithRentalStatus);
        console.log(
          '✅ [CHAT] 채팅방 목록 조회 성공:',
          chatRoomsWithRentalStatus.length,
          '개 (최신순 정렬)'
        );
      } else {
        console.log('⚠️ [CHAT] 빈 채팅방 목록 또는 잘못된 형식');
        setChatRooms([]);
      }
    } catch (error: any) {
      console.error('❌ [CHAT] 채팅방 목록 조회 실패:', error);
      console.error('❌ [CHAT] 에러 메시지:', error.message);
      console.error('❌ [CHAT] 에러 응답:', error.response?.data);
      console.error('❌ [CHAT] 에러 상태코드:', error.response?.status);
      console.error('❌ [CHAT] 요청 URL:', error.config?.url);
      console.error('❌ [CHAT] 요청 헤더:', error.config?.headers);

      // 500 에러의 경우 추가 정보 로깅
      if (error.response?.status === 500) {
        console.error('🚨 [CHAT] 서버 내부 에러 (500) - 백엔드 확인 필요');
        console.error('🚨 [CHAT] 에러 상세:', {
          timestamp: error.response?.data?.timestamp,
          path: error.response?.data?.path,
          error: error.response?.data?.error,
        });
      }

      // API 실패 시 샘플 데이터로 폴백 (개발 중에만)
      if (__DEV__) {
        console.log('🔄 [CHAT] API 실패로 샘플 데이터 로드 (개발 모드)');
        const sampleChatRooms: ChatRoomResponse[] = [
          {
            chatRoomId: 1,
            itemId: 9, // 실제 존재하는 아이템 ID 사용
            chatRoomName: '가방 대여해요ㅕㅇ 채팅방',
            lastMessage: '안녕하세요! 가방 대여 가능한가요?',
            otherUserId: 1,
            otherUserName: '길태은',
            itemImageUrl:
              'uploads/2025/09/25/1/adb4bd35a3834cf18de36cec43790d72.png',
            opponentProfileImageUrl:
              'http://k.kakaocdn.net/dn/b3W498/btsL3PSHiCC/PAk1Ii6K6TEJJjXjLRmedK/img_110x110.jpg',
            lastMessageTime: new Date().toISOString(),
            unreadCount: 2,
          },
          {
            chatRoomId: 2,
            itemId: 11, // 실제 존재하는 아이템 ID 사용
            chatRoomName: '깡 대여 채팅방',
            lastMessage: '언제 만날까요?',
            otherUserId: 4,
            otherUserName: '실험용쥐',
            itemImageUrl:
              'uploads/2025/09/25/4/c047a03779fd4c9182f7c4915a3b5820.jpeg',
            opponentProfileImageUrl: undefined,
            lastMessageTime: new Date(Date.now() - 3600000).toISOString(),
            unreadCount: 0,
          },
        ];

        setChatRooms(sampleChatRooms);
        setError(null); // 샘플 데이터를 표시하므로 에러 상태 제거
      } else {
        // 프로덕션에서는 빈 배열과 에러 메시지 표시
        setChatRooms([]);
        setError(
          error instanceof Error ? error.message : '채팅방 목록 조회 실패'
        );
      }
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadChatRooms();
  }, []);

  // 탭이 포커스될 때마다 채팅방 목록 새로고침
  useFocusEffect(
    useCallback(() => {
      loadChatRooms();
    }, [])
  );

  const handleRoomPress = async (chat: ChatRoomResponse) => {
    try {
      // 이미 조회된 렌탈 상태 사용
      console.log('🚀 [CHAT] 채팅방으로 이동 - 렌탈 상태 전달:', {
        itemId: chat.itemId,
        itemStatus: chat.itemStatus,
        rentalStatus: chat.rentalStatus,
        rentalId: chat.rentalId,
        chatRoomId: chat.chatRoomId,
      });

      const roomData = {
        chatRoomId: chat.chatRoomId,
        itemTitle: chat.chatRoomName,
        itemImage: chat.itemImageUrl || '',
        otherUser: {
          id: chat.otherUserId,
          name: chat.otherUserName,
        },
        user: currentUser,
        // 렌탈 상태 정보 (이미 조회됨)
        itemStatus: chat.itemStatus,
        rentalStatus: chat.rentalStatus,
        rentalId: chat.rentalId,
      };

      if (onRoomPress) {
        onRoomPress(roomData);
      } else {
        // 기본 동작: 채팅방으로 이동
        router.push({
          pathname: `/chat-room/[id]`,
          params: {
            id: chat.chatRoomId.toString(),
            postId: chat.itemId.toString(),
            ownerId: chat.otherUserId.toString(),
            ownerName: chat.otherUserName,
            ownerAvatar: chat.opponentProfileImageUrl || '',
            itemTitle: chat.chatRoomName,
            itemImage: chat.itemImageUrl || '',
            itemStatus: chat.itemStatus,
            rentalStatus: chat.rentalStatus,
            rentalId: chat.rentalId?.toString() || '',
          },
        });
      }
    } catch (error) {
      console.error('❌ [CHAT] 아이템 정보 조회 실패:', error);
      // 실패 시 기존 방식 사용 (fallback)
      const fallbackRoomData = {
        chatRoomId: chat.chatRoomId,
        itemTitle: chat.chatRoomName,
        itemImage: chat.itemImageUrl || '',
        otherUser: {
          id: chat.otherUserId,
          name: chat.otherUserName,
        },
        user: currentUser,
      };

      if (onRoomPress) {
        onRoomPress(fallbackRoomData);
      } else {
        router.push({
          pathname: `/chat-room/[id]`,
          params: {
            id: chat.chatRoomId.toString(),
            postId: chat.itemId.toString(),
            ownerId: chat.otherUserId.toString(),
            ownerName: chat.otherUserName,
            ownerAvatar: chat.opponentProfileImageUrl || '',
            itemTitle: chat.chatRoomName,
            itemImage: chat.itemImageUrl || '',
          },
        });
      }
    }
  };

  const handleDeleteRoom = async (chatRoomId: number) => {
    if (onDeletePress) {
      onDeletePress(chatRoomId.toString());
    } else {
      Alert.alert('채팅방 삭제', '정말로 이 채팅방을 삭제하시겠습니까?', [
        {
          text: '취소',
          style: 'cancel',
        },
        {
          text: '삭제',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteChatRoom(chatRoomId);
              setChatRooms((prev) =>
                prev.filter((room) => room.chatRoomId !== chatRoomId)
              );
              console.log('✅ [CHAT] 채팅방 삭제 성공:', chatRoomId);
            } catch (error) {
              console.error('❌ [CHAT] 채팅방 삭제 실패:', error);
              Alert.alert('오류', '채팅방 삭제에 실패했습니다.');
            }
          },
        },
      ]);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>채팅방 목록을 불러오는 중...</Text>
      </View>
    );
  }

  if (error && chatRooms.length === 0) {
    return (
      <View style={styles.errorContainer}>
        <Text color="error">{error}</Text>
      </View>
    );
  }

  if (chatRooms.length === 0) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.emptyContainer}
        refreshControl={
          refreshEnabled ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                loadChatRooms(true);
              }}
            />
          ) : undefined
        }
      >
        <View style={styles.emptyStateContainer}>
          <MessageCircle size={64} color="#D1D5DB" />
          <Text variant="subtitle" weight="medium" style={styles.emptyTitle}>
            {emptyMessage}
          </Text>
          <Text
            variant="label"
            color="secondary"
            align="center"
            style={styles.emptySubtitle}
          >
            {emptySubMessage}
          </Text>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        refreshEnabled ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              loadChatRooms(true);
            }}
          />
        ) : undefined
      }
    >
      {chatRooms.map((chat) => (
        <SwipeableChatItem
          key={chat.chatRoomId}
          chat={chat}
          onPress={() => handleRoomPress(chat)}
          onDelete={() => handleDeleteRoom(chat.chatRoomId)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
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
  emptyTitle: {
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    lineHeight: 20,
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
  chatItem: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  chatContent: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  userName: {},
  // 겹쳐진 이미지 컨테이너 스타일
  overlappedImageContainer: {
    position: 'relative',
    width: 60,
    height: 60,
    marginRight: 12,
  },
  itemImageLarge: {
    width: 60,
    height: 60,
    borderRadius: 12,
  },
  avatarImageOverlapped: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarContainerOverlapped: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarTextSmall: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  itemImagePlaceholder: {
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemImagePlaceholderText: {
    fontSize: 16,
    color: '#9CA3AF',
  },
  timestamp: {},
  lastMessage: {
    color: '#9CA3AF',
  },
  unreadBadge: {
    backgroundColor: Colors.primary,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  unreadText: {
    color: 'white',
  },
  // 스와이프 관련 스타일
  swipeContainer: {
    position: 'relative',
  },
  deleteBackground: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 80,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButton: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteText: {
    marginTop: 4,
    fontSize: 12,
  },
  chatItemContainer: {
    backgroundColor: '#FFFFFF',
  },
  chatHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusTag: {
    backgroundColor: '#EF4444', // 빨간색으로 변경
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
  },
});
