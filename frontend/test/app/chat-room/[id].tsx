import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Send, QrCode } from 'lucide-react-native';
import { useUser } from '@/stores/userStore';
import { useAuth } from '@/stores/authStore';
import { ComponentColors } from '@/constants/Theme';
import Header from '@/components/Header';
import Input from '@/components/Input';
import AppText from '@/components/AppText';
import { getChatMessages, ChatMessage, MessageType } from '@/api/chatApi';
import { useWebSocket } from '@/hooks/useWebSocket';

const Text = AppText;

interface Message {
  id: string;
  text: string;
  isMe: boolean;
  timestamp: string;
  avatar?: string;
}

interface ChatRoomData {
  id: string;
  otherUser: {
    name: string;
    avatar: string;
  };
  itemTitle: string;
  itemImage: string;
  isRenting?: boolean;
}

// 채팅방별 메시지 데이터
const CHAT_MESSAGES: { [key: string]: Message[] } = {
  sample_chat_1: [
    {
      id: '1',
      text: '안녕하세요! 캠핑 텐트 대여 문의드립니다.',
      isMe: true,
      timestamp: '14:30',
    },
    {
      id: '2',
      text: '안녕하세요! 언제 사용하실 예정이신가요?',
      isMe: false,
      timestamp: '14:32',
      avatar:
        'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=100',
    },
    {
      id: '3',
      text: '이번 주말 1박2일로 사용하고 싶습니다.',
      isMe: true,
      timestamp: '14:33',
    },
    {
      id: '4',
      text: '네, 가능합니다! 내일 오후 3시에 만날까요?',
      isMe: false,
      timestamp: '14:35',
      avatar:
        'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=100',
    },
  ],
  sample_chat_2: [
    {
      id: '1',
      text: '전동드릴 대여 가능한가요?',
      isMe: true,
      timestamp: '11:15',
    },
    {
      id: '2',
      text: '네, 가능합니다! 언제 필요하신가요?',
      isMe: false,
      timestamp: '11:18',
      avatar:
        'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=100',
    },
    {
      id: '3',
      text: '내일부터 3일간 사용하고 싶어요.',
      isMe: true,
      timestamp: '11:20',
    },
    {
      id: '4',
      text: '전동드릴 사용법 알려주세요',
      isMe: true,
      timestamp: '11:22',
    },
  ],
};

// 채팅방별 데이터
const CHAT_ROOM_DATA: { [key: string]: ChatRoomData } = {
  sample_chat_1: {
    id: 'sample_chat_1',
    otherUser: {
      name: '민수님',
      avatar:
        'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=100',
    },
    itemTitle: '캠핑 텐트 대여',
    itemImage:
      'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=100',
    isRenting: false,
  },
  sample_chat_2: {
    id: 'sample_chat_2',
    otherUser: {
      name: '영희님',
      avatar:
        'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=100',
    },
    itemTitle: '전동드릴 대여',
    itemImage:
      'https://images.pexels.com/photos/162553/keys-workshop-mechanic-tools-162553.jpeg?auto=compress&cs=tinysrgb&w=100',
    isRenting: true,
  },
};

export default function ChatRoomScreen() {
  const params = useLocalSearchParams();
  const { id, postId, ownerId, ownerName, ownerAvatar, itemTitle, itemImage } =
    params;
  const router = useRouter();
  const { currentUser } = useUser();
  const { accessToken } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [chatRoom, setChatRoom] = useState<ChatRoomData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  const chatRoomId = parseInt(id as string);

  // 웹소켓 연결
  const { isConnected, connectionError, sendMessage, updateLastRead } = useWebSocket({
    chatRoomId,
    userId: currentUser.id ? parseInt(currentUser.id) : 0,
    userName: currentUser.name || '사용자',
    token: accessToken || '',
    onMessageReceived: (message: ChatMessage) => {
      setMessages(prev => [...prev, message]);
      // 새 메시지가 도착하면 하단으로 스크롤
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  });

  // 디버깅: 웹소켓 연결 상태 및 사용자 정보 로그
  useEffect(() => {
    console.log('🔍 [CHAT DEBUG] 웹소켓 연결 상태:', isConnected);
    console.log('🔍 [CHAT DEBUG] 사용자 ID:', currentUser.id);
    console.log('🔍 [CHAT DEBUG] 토큰 존재:', !!accessToken);
    console.log('🔍 [CHAT DEBUG] 채팅방 ID:', chatRoomId);
  }, [isConnected, currentUser.id, accessToken, chatRoomId]);

  useEffect(() => {
    fetchChatMessages();
    
    // 파라미터가 있으면 새로운 채팅방 정보로 설정
    if (ownerName && ownerAvatar && itemTitle && itemImage) {
      setChatRoom({
        id: id as string,
        otherUser: {
          name: ownerName as string,
          avatar: ownerAvatar as string,
        },
        itemTitle: itemTitle as string,
        itemImage: itemImage as string,
        isRenting: false,
      });
    } else {
      // 기존 채팅방 데이터 로드 (임시)
      const existingChatRoom = CHAT_ROOM_DATA[id as string];
      if (existingChatRoom) {
        setChatRoom(existingChatRoom);
      } else {
        // 기본 채팅방 정보 설정 (채팅방이 없어도 화면이 보이도록)
        setChatRoom({
          id: id as string,
          otherUser: {
            name: '사용자',
            avatar: 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=200',
          },
          itemTitle: '채팅방',
          itemImage: 'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=400',
          isRenting: false,
        });
      }
    }
  }, [id, ownerName, ownerAvatar, itemTitle, itemImage]);

  const fetchChatMessages = async () => {
    if (!chatRoomId) {
      setLoading(false); // 채팅방 ID가 없어도 로딩 해제
      return;
    }
    
    // 채팅방 정보가 설정되면 바로 로딩 해제 (메시지는 백그라운드에서 로드)
    setLoading(false);
    
    try {
      const response = await getChatMessages(chatRoomId);
      setMessages(response.messages);
      console.log('📨 [CHAT] 메시지 목록 조회 성공:', response.messages.length, '개');
    } catch (error) {
      console.error('❌ [CHAT] 메시지 목록 조회 실패:', error);
      // 메시지 로드 실패해도 채팅방은 보여줌 (빈 메시지 리스트로)
      setMessages([]);
    }
  };

  const handleSendMessage = () => {
    console.log('🔍 [CHAT DEBUG] 메시지 전송 시도:', {
      inputText: inputText.trim(),
      isConnected,
      chatRoomId,
      userId: currentUser.id ? parseInt(currentUser.id) : 0
    });

    if (inputText.trim() === '') {
      console.log('❌ [CHAT DEBUG] 빈 메시지');
      return;
    }

    if (!isConnected) {
      console.log('❌ [CHAT DEBUG] 웹소켓 연결되지 않음');
      Alert.alert('오류', '채팅 서버에 연결되지 않았습니다.');
      return;
    }

    const success = sendMessage(inputText.trim(), MessageType.TEXT);
    console.log('🔍 [CHAT DEBUG] 메시지 전송 결과:', success);
    
    if (success) {
      setInputText('');
      // 메시지 전송 후 하단으로 스크롤
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } else {
      Alert.alert('오류', '메시지 전송에 실패했습니다. 연결을 확인해주세요.');
    }
  };

  const handleQRPayment = () => {
    if (chatRoom?.isRenting) {
      // 대여 중이면 QR 반납 페이지로
      router.push({
        pathname: '/qr-return',
        params: {
          postId: postId,
          itemTitle: chatRoom.itemTitle,
          itemImage: chatRoom.itemImage,
          ownerName: chatRoom.otherUser.name,
          chatRoomId: id,
        },
      });
    } else {
      // 대여 전이면 QR 대여 페이지로
      router.push({
        pathname: '/qr-payment',
        params: {
          postId: postId,
          itemTitle: chatRoom?.itemTitle || itemTitle,
          itemImage: chatRoom?.itemImage || itemImage,
          ownerName: chatRoom?.otherUser.name || ownerName,
          chatRoomId: id,
        },
      });
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isMe = item.userId === (currentUser.id ? parseInt(currentUser.id) : 0);
    
    return (
      <View
        style={[
          styles.messageContainer,
          isMe ? styles.myMessage : styles.otherMessage,
        ]}
      >
        {!isMe && (
          <View style={styles.otherUserAvatar}>
            <Text style={styles.avatarText}>
              {item.userName.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        <View
          style={[
            styles.messageBubble,
            isMe ? styles.myBubble : styles.otherBubble,
          ]}
        >
          <Text
            style={[
              styles.messageText,
              isMe ? styles.myMessageText : styles.otherMessageText,
            ]}
          >
            {item.content}
          </Text>
          <Text
            style={[
              styles.messageTime,
              isMe ? styles.myMessageTime : styles.otherMessageTime,
            ]}
          >
            {new Date(item.createdAt).toLocaleTimeString('ko-KR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <Header showBack />
        <View style={styles.loadingContainer}>
          <Text>채팅방을 불러오는 중...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <Header showBack />
        <View style={styles.errorContainer}>
          <Text color="error">{error}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!chatRoom) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header
        title={
          <View style={styles.headerInfo}>
            {chatRoom.itemImage ? (
              <Image
                source={{ uri: chatRoom.itemImage }}
                style={styles.headerItemImage}
              />
            ) : (
              <View style={[styles.headerItemImage, { backgroundColor: '#F3F4F6' }]} />
            )}
            {chatRoom.isRenting && (
              <View style={styles.rentingBadge}>
                <Text style={styles.rentingText}>대여중</Text>
              </View>
            )}
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>{chatRoom.otherUser.name}</Text>
              <Text style={styles.headerSubtitle}>{chatRoom.itemTitle}</Text>
              {!isConnected && (
                <Text style={styles.connectionStatus}>연결 중...</Text>
              )}
            </View>
          </View>
        }
        right={
          chatRoom.otherUser.avatar ? (
            <Image
              source={{ uri: chatRoom.otherUser.avatar }}
              style={styles.headerAvatar}
            />
          ) : (
            <View style={styles.headerAvatarPlaceholder}>
              <Text style={styles.headerAvatarText}>
                {chatRoom.otherUser.name.charAt(0).toUpperCase()}
              </Text>
            </View>
          )
        }
        showBack
      />

      {/* 메시지 목록 */}
      <KeyboardAvoidingView
        style={styles.contentContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          style={styles.messagesList}
          contentContainerStyle={[
            styles.messagesContent,
            messages.length === 0 && styles.emptyMessagesContent
          ]}
          ListEmptyComponent={
            <View style={styles.emptyMessageContainer}>
              <Text style={styles.emptyMessageText}>
                첫 메시지를 보내보세요! 👋
              </Text>
            </View>
          }
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
        />

        {/* 입력창 */}
        <View style={styles.inputContainer}>
          <TouchableOpacity style={styles.qrButton} onPress={handleQRPayment}>
            <QrCode
              size={20}
              color={
                chatRoom.isRenting ? '#EF4444' : ComponentColors.button.primary
              }
            />
          </TouchableOpacity>
          <Input
            placeholder="메시지를 입력하세요..."
            value={inputText}
            onChangeText={setInputText}
            variant="rounded"
            multiline
            maxLength={500}
            onSubmitEditing={handleSendMessage}
            blurOnSubmit={false}
            containerStyle={styles.chatInputContainer}
            inputStyle={styles.chatInputStyle}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              inputText.trim()
                ? styles.sendButtonActive
                : styles.sendButtonInactive,
            ]}
            onPress={handleSendMessage}
            disabled={!inputText.trim()}
          >
            <Send size={20} color={inputText.trim() ? 'white' : '#9CA3AF'} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  headerInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  headerItemImage: {
    width: 32,
    height: 32,
    borderRadius: 6,
    marginRight: 8,
  },
  rentingBadge: {
    position: 'absolute',
    top: -4,
    right: 4,
    backgroundColor: '#EF4444',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    zIndex: 1,
  },
  rentingText: {
    fontSize: 10,
    fontWeight: '600',
    color: 'white',
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginLeft: 8,
  },
  contentContainer: {
    flex: 1,
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    paddingBottom: 8,
  },
  emptyMessagesContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyMessageContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyMessageText: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  myMessage: {
    justifyContent: 'flex-end',
  },
  otherMessage: {
    justifyContent: 'flex-start',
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
  connectionStatus: {
    fontSize: 10,
    color: '#EF4444',
    marginTop: 2,
  },
  headerAvatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: ComponentColors.button.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  headerAvatarText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  otherUserAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: ComponentColors.button.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    marginTop: 4,
  },
  avatarText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  messageBubble: {
    maxWidth: '70%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
  },
  myBubble: {
    backgroundColor: ComponentColors.chat.myBubble,
    borderBottomRightRadius: 4,
  },
  otherBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  myMessageText: {
    color: 'white',
  },
  otherMessageText: {
    color: '#111827',
  },
  messageTime: {
    fontSize: 11,
    marginTop: 4,
  },
  myMessageTime: {
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'right',
  },
  otherMessageTime: {
    color: '#9CA3AF',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'android' ? 16 : 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  qrButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    maxHeight: 100,
    fontSize: 14,
    color: '#111827',
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonActive: {
    backgroundColor: ComponentColors.chat.myBubble,
  },
  sendButtonInactive: {
    backgroundColor: '#F3F4F6',
  },
  chatInputContainer: {
    flex: 1,
    marginBottom: 0,
    marginRight: 8,
  },
  chatInputStyle: {
    fontSize: 14,
    maxHeight: 100,
  },
});
