import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  RefreshControl,
  Animated,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { MessageCircle, Clock, Trash2 } from 'lucide-react-native';
import { PanGestureHandler, State } from 'react-native-gesture-handler';
import { useChat } from '@/stores/chatStore';
import { useUser } from '@/stores/userStore';
import Colors from '@/constants/Theme';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
import { useImageUrl } from '@/hooks/useImageUrl';
import {
  getChatRooms,
  getAllUserChatRooms,
  deleteChatRoom,
  ChatRoomResponse,
} from '@/api/chatApi';
import { getItem } from '@/api/itemApi';
const Text = AppText;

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
                <Text variant="body" weight="semibold" style={styles.userName}>
                  {chat.otherUserName}
                </Text>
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
                {chat.lastMessage}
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
                  {chat.unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </Animated.View>
      </PanGestureHandler>
    </View>
  );
}

export default function ChatScreen() {
  const { getChatRoomsForUser, markAsRead } = useChat();
  const { currentUser } = useUser();
  const router = useRouter();
  const [chatRooms, setChatRooms] = useState<ChatRoomResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // 현재 사용자 ID에 따른 채팅방 가져오기 (로컬 스토어에서)
  const chats = getChatRoomsForUser(currentUser.id);

  // 페이지에 포커스가 돌아올 때마다 채팅방 목록 새로고침
  useFocusEffect(
    React.useCallback(() => {
      console.log('📱 [CHAT LIST] 페이지 포커스 - 채팅방 목록 새로고침');
      fetchChatRooms();
    }, [])
  );

  const fetchChatRooms = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('📝 [CHAT] 채팅방 목록 조회 시작');

      // 실제 API 호출 시도
      console.log('🌐 [CHAT] API 호출 시도: /v1/items/chat/rooms');
      const chatRoomsData = await getAllUserChatRooms();
      console.log('✅ [CHAT] API 응답 성공:', chatRoomsData);

      if (chatRoomsData && Array.isArray(chatRoomsData)) {
        // 최신순으로 정렬 (lastMessageTime 기준)
        const sortedChatRooms = chatRoomsData.sort((a, b) => {
          const timeA = new Date(a.lastMessageTime).getTime();
          const timeB = new Date(b.lastMessageTime).getTime();
          return timeB - timeA; // 내림차순 (최신순)
        });

        setChatRooms(sortedChatRooms);
        console.log(
          '✅ [CHAT] 채팅방 목록 조회 성공:',
          sortedChatRooms.length,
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

      // API 실패 시 샘플 데이터로 폴백
      console.log('🔄 [CHAT] API 실패로 샘플 데이터 로드');
      const sampleChatRooms: ChatRoomResponse[] = [
        {
          chatRoomId: 1,
          itemId: 1,
          chatRoomName: '캠핑 텐트 대여',
          lastMessage: '내일 오후 3시에 만날까요?',
          otherUserId: 2,
          otherUserName: '민수님',
          itemImageUrl:
            'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=100',
          opponentProfileImageUrl:
            'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=100',
          lastMessageTime: new Date().toISOString(),
          unreadCount: 2,
        },
        {
          chatRoomId: 2,
          itemId: 2,
          chatRoomName: '전동드릴 대여',
          lastMessage: '전동드릴 사용법 알려주세요',
          otherUserId: 3,
          otherUserName: '영희님',
          itemImageUrl:
            'https://images.pexels.com/photos/162553/keys-workshop-mechanic-tools-162553.jpeg?auto=compress&cs=tinysrgb&w=100',
          opponentProfileImageUrl:
            'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=100',
          lastMessageTime: new Date(Date.now() - 3600000).toISOString(),
          unreadCount: 0,
        },
      ];

      setChatRooms(sampleChatRooms);
      setError(
        error instanceof Error ? error.message : '채팅방 목록 조회 실패'
      );
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchChatRooms();
    setRefreshing(false);
  };

  const handleChatPress = async (chat: ChatRoomResponse) => {
    // 로컬 스토어의 채팅방일 경우 markAsRead 호출
    if (typeof chat.chatRoomId === 'string') {
      markAsRead(chat.chatRoomId);
    }

    try {
      // 아이템 정보를 조회하여 실제 소유자 정보 가져오기
      console.log('🔍 [CHAT] 아이템 정보 조회 시작:', chat.itemId);
      const itemData = await getItem(chat.itemId);
      console.log('✅ [CHAT] 아이템 정보 조회 성공:', {
        itemId: itemData.id,
        ownerId: itemData.ownerId,
        ownerName: itemData.ownerName,
        title: itemData.title,
      });

      // 채팅방으로 이동하면서 올바른 소유자 정보 전달
      router.push({
        pathname: `/chat-room/[id]`,
        params: {
          id: chat.chatRoomId.toString(),
          postId: chat.itemId.toString(),
          ownerId: itemData.ownerId.toString(), // ✅ 실제 아이템 소유자 ID
          ownerName: itemData.ownerName, // ✅ 실제 아이템 소유자 이름
          ownerAvatar: chat.opponentProfileImageUrl || '', // 프로필 이미지 URL 전달
          itemTitle: itemData.title, // ✅ 실제 아이템 제목
          itemImage: chat.itemImageUrl || '',
        },
      });
    } catch (error) {
      console.error('❌ [CHAT] 아이템 정보 조회 실패:', error);
      // 실패 시 기존 방식 사용 (fallback)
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
  };

  const handleDeleteChatRoom = async (chatRoomId: number) => {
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
            // 채팅방 목록에서 제거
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
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header title="채팅" />

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text>채팅방 목록을 불러오는 중...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text color="error">{error}</Text>
        </View>
      ) : chatRooms.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MessageCircle size={64} color="#D1D5DB" />
          <Text variant="subtitle" weight="medium" style={styles.emptyTitle}>
            아직 채팅이 없어요
          </Text>
          <Text
            variant="label"
            color="secondary"
            align="center"
            style={styles.emptySubtitle}
          >
            관심 있는 물건에 문의해보세요
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.chatList}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {chatRooms.map((chat) => (
            <SwipeableChatItem
              key={chat.chatRoomId}
              chat={chat}
              onPress={() => handleChatPress(chat)}
              onDelete={() => handleDeleteChatRoom(chat.chatRoomId)}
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    lineHeight: 20,
  },
  chatList: {
    flex: 1,
  },
  chatItem: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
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
  avatarContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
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
  // 기존 스타일 (호환성 유지)
  itemImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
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
  itemTitle: {
    marginBottom: 4,
  },
  lastMessage: {
    color: '#9CA3AF', // 회색으로 변경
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
});
