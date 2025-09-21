import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MessageCircle, Clock } from 'lucide-react-native';
import { useUser } from '@/stores/userStore';
import Colors from '@/constants/Theme';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
import { getChatRooms, ChatRoomResponse } from '@/api/chatApi';
const Text = AppText;

export default function ChatScreen() {
  const { currentUser } = useUser();
  const router = useRouter();
  const [chatRooms, setChatRooms] = useState<ChatRoomResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchChatRooms();
  }, []);

  const fetchChatRooms = async () => {
    setLoading(true);
    setError(null);
    try {
      // TODO: 사용자의 아이템 목록을 먼저 가져와서 각 아이템별 채팅방 조회
      // 현재는 임시로 빈 배열 반환
      console.log('📝 [CHAT] 채팅방 목록 조회 (구현 예정)');
      setChatRooms([]);
    } catch (error) {
      console.error('❌ [CHAT] 채팅방 목록 조회 실패:', error);
      setError(error instanceof Error ? error.message : '채팅방 목록 조회 실패');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchChatRooms();
    setRefreshing(false);
  };

  const handleChatPress = (chatRoomId: number) => {
    router.push(`/chat-room/${chatRoomId}`);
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
            <TouchableOpacity
              key={chat.chatRoomId}
              style={styles.chatItem}
              onPress={() => handleChatPress(chat.chatRoomId)}
            >
              <View style={styles.avatarContainer}>
                <Text style={styles.avatarText}>
                  {chat.otherUserName.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.chatContent}>
                <View style={styles.chatHeader}>
                  <Text
                    variant="body"
                    weight="semibold"
                    style={styles.userName}
                  >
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
                <Text
                  variant="caption"
                  color="secondary"
                  style={styles.itemTitle}
                  numberOfLines={1}
                >
                  {chat.chatRoomName}
                </Text>
                <Text
                  variant="body"
                  style={styles.lastMessage}
                  numberOfLines={1}
                >
                  {chat.lastMessage}
                </Text>
              </View>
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
  timestamp: {},
  itemTitle: {
    marginBottom: 4,
  },
  lastMessage: {
    color: '#374151',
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
});
