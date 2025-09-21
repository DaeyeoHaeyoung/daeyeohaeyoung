import React from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MessageCircle, Clock } from 'lucide-react-native';
import { useChat } from '@/stores/chatStore';
import { useUser } from '@/stores/userStore';
import Colors from '@/constants/Theme';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
const Text = AppText;

export default function ChatScreen() {
  const { getChatRoomsForUser, markAsRead } = useChat();
  const { currentUser } = useUser();
  const router = useRouter();

  // 현재 사용자 ID에 따른 채팅방 가져오기
  const chats = getChatRoomsForUser(currentUser.id);

  console.log(
    '💬 [CHAT] 현재 사용자:',
    currentUser.name,
    '(ID:',
    currentUser.id,
    ')'
  );
  console.log('💬 [CHAT] 표시할 채팅방 수:', chats.length);

  if (chats.length > 0) {
    console.log('💬 [CHAT] 채팅 상대:', chats[0].otherUser.name);
    console.log('💬 [CHAT] 마지막 메시지:', chats[0].lastMessage);
  }

  const handleChatPress = (chatId: string) => {
    markAsRead(chatId);
    router.push(`/chat-room/${chatId}`);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header title="채팅" />

      {chats.length === 0 ? (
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
        <ScrollView style={styles.chatList}>
          {chats.map((chat) => (
            <TouchableOpacity
              key={chat.id}
              style={styles.chatItem}
              onPress={() => handleChatPress(chat.id)}
            >
              <Image
                source={{ uri: chat.itemImage }}
                style={styles.itemImage}
              />
              <Image
                source={{ uri: chat.otherUser.avatar }}
                style={styles.avatar}
              />
              <View style={styles.chatContent}>
                <View style={styles.chatHeader}>
                  <Text
                    variant="body"
                    weight="semibold"
                    style={styles.userName}
                  >
                    {chat.otherUser.name}
                  </Text>
                  <Text
                    variant="caption"
                    color="tertiary"
                    style={styles.timestamp}
                  >
                    {chat.timestamp}
                  </Text>
                </View>
                <Text
                  variant="caption"
                  color="secondary"
                  style={styles.itemTitle}
                  numberOfLines={1}
                >
                  {chat.itemTitle}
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
  itemImage: {
    width: 40,
    height: 40,
    borderRadius: 6,
    marginRight: 8,
  },
  avatar: {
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
