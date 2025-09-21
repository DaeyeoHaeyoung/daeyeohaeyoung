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
import { ComponentColors } from '@/constants/Theme';
import Header from '@/components/Header';
import Input from '@/components/Input';
import AppText from '@/components/AppText';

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
  // 철수 → 영희 채팅방 (철수 관점)
  chat_chulsoo_younghee: [
    {
      id: '1',
      text: '캠핑 텐트 언제 빌려주실 수 있나요?',
      isMe: false, // 영희가 보낸 메시지
      timestamp: '오후 2:30',
      avatar:
        'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=100',
    },
    {
      id: '2',
      text: '네, 언제든지 가능합니다! 언제 사용하실 예정이신가요?',
      isMe: true, // 철수가 보낸 메시지
      timestamp: '오후 2:32',
    },
    {
      id: '3',
      text: '이번 주말 1박2일로 사용하고 싶습니다.',
      isMe: false, // 영희가 보낸 메시지
      timestamp: '오후 2:33',
      avatar:
        'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=100',
    },
    {
      id: '4',
      text: '네, 가능합니다! 내일 오후 3시에 만날까요?',
      isMe: true, // 철수가 보낸 메시지
      timestamp: '오후 2:35',
    },
  ],
  // 영희 → 철수 채팅방 (영희 관점)
  chat_younghee_chulsoo: [
    {
      id: '1',
      text: '캠핑 텐트 언제 빌려주실 수 있나요?',
      isMe: true, // 영희가 보낸 메시지
      timestamp: '오후 2:30',
    },
    {
      id: '2',
      text: '네, 언제든지 가능합니다! 언제 사용하실 예정이신가요?',
      isMe: false, // 철수가 보낸 메시지
      timestamp: '오후 2:32',
      avatar:
        'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=100',
    },
    {
      id: '3',
      text: '이번 주말 1박2일로 사용하고 싶습니다.',
      isMe: true, // 영희가 보낸 메시지
      timestamp: '오후 2:33',
    },
    {
      id: '4',
      text: '네, 가능합니다! 내일 오후 3시에 만날까요?',
      isMe: false, // 철수가 보낸 메시지
      timestamp: '오후 2:35',
      avatar:
        'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=100',
    },
  ],
  // 기존 샘플 채팅방들 (호환성 유지)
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
  // 철수 → 영희 채팅방
  chat_chulsoo_younghee: {
    id: 'chat_chulsoo_younghee',
    otherUser: {
      name: '이영희',
      avatar:
        'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=100',
    },
    itemTitle: '캠핑 텐트 대여',
    itemImage:
      'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=100',
    isRenting: false,
  },
  // 영희 → 철수 채팅방
  chat_younghee_chulsoo: {
    id: 'chat_younghee_chulsoo',
    otherUser: {
      name: '김철수',
      avatar:
        'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=100',
    },
    itemTitle: '캠핑 텐트 대여',
    itemImage:
      'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=100',
    isRenting: false,
  },
  // 기존 샘플 채팅방들 (호환성 유지)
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
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [chatRoom, setChatRoom] = useState<ChatRoomData | null>(null);
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    const chatId = id as string;

    // 파라미터가 있으면 새로운 채팅방 정보로 설정
    if (ownerName && ownerAvatar && itemTitle && itemImage) {
      setChatRoom({
        id: chatId,
        otherUser: {
          name: ownerName as string,
          avatar: ownerAvatar as string,
        },
        itemTitle: itemTitle as string,
        itemImage: itemImage as string,
        isRenting: false,
      });

      // 새로운 채팅방이면 빈 메시지 목록으로 시작
      setMessages([]);
    } else {
      // 기존 채팅방 데이터 로드
      const existingChatRoom = CHAT_ROOM_DATA[chatId];
      const existingMessages = CHAT_MESSAGES[chatId] || [];

      if (existingChatRoom) {
        setChatRoom(existingChatRoom);
        setMessages(existingMessages);
      }
    }
  }, [id, ownerName, ownerAvatar, itemTitle, itemImage]);

  const handleSendMessage = () => {
    if (inputText.trim() === '') return;

    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes();

    // 당근마켓 스타일 시간 형식 (오전/오후)
    const timeString =
      hour < 12
        ? `오전 ${hour}:${minute.toString().padStart(2, '0')}`
        : `오후 ${hour - 12}:${minute.toString().padStart(2, '0')}`;

    const newMessage: Message = {
      id: Date.now().toString(),
      text: inputText.trim(),
      isMe: true,
      timestamp: timeString,
    };

    setMessages((prevMessages) => [...prevMessages, newMessage]);
    setInputText('');

    // 메시지 전송 후 하단으로 스크롤
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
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

  // QR 스캔 핸들러 (구매자용)
  const handleQRScan = () => {
    // QR 스캔 시뮬레이션 - 구매자용 페이지로 이동
    router.push({
      pathname: '/qr-rental',
      params: {
        postId: postId,
        itemTitle: chatRoom?.itemTitle || itemTitle,
        itemImage: chatRoom?.itemImage || itemImage,
        ownerName: chatRoom?.otherUser.name || ownerName,
        chatRoomId: id,
      },
    });
  };

  const renderMessage = ({ item }: { item: Message }) => {
    return (
      <View
        style={[
          styles.messageContainer,
          item.isMe ? styles.myMessage : styles.otherMessage,
        ]}
      >
        {!item.isMe && (
          <Image
            source={{ uri: item.avatar || chatRoom?.otherUser.avatar }}
            style={styles.messageAvatar}
          />
        )}
        <View
          style={[
            styles.messageBubble,
            item.isMe ? styles.myBubble : styles.otherBubble,
          ]}
        >
          <Text
            style={[
              styles.messageText,
              item.isMe ? styles.myMessageText : styles.otherMessageText,
            ]}
          >
            {item.text}
          </Text>
          <Text
            style={[
              styles.messageTime,
              item.isMe ? styles.myMessageTime : styles.otherMessageTime,
            ]}
          >
            {item.timestamp}
          </Text>
        </View>
      </View>
    );
  };

  if (!chatRoom) {
    return null; // 로딩 중
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <Header
        title={
          <View style={styles.headerInfo}>
            <Image
              source={{ uri: chatRoom.itemImage }}
              style={styles.headerItemImage}
            />
            {chatRoom.isRenting && (
              <View style={styles.rentingBadge}>
                <Text style={styles.rentingText}>대여중</Text>
              </View>
            )}
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>{chatRoom.otherUser.name}</Text>
              <Text style={styles.headerSubtitle}>{chatRoom.itemTitle}</Text>
            </View>
          </View>
        }
        right={
          <Image
            source={{ uri: chatRoom.otherUser.avatar }}
            style={styles.headerAvatar}
          />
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
          contentContainerStyle={styles.messagesContent}
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
        />

        {/* 입력창 */}
        <View style={styles.inputContainer}>
          {/* 사용자 ID에 따라 다른 버튼 표시 */}
          {currentUser.id === 1 ? (
            // 철수(판매자) - QR 생성 버튼
            <TouchableOpacity style={styles.qrButton} onPress={handleQRPayment}>
              <QrCode
                size={20}
                color={
                  chatRoom.isRenting
                    ? '#EF4444'
                    : ComponentColors.button.primary
                }
              />
            </TouchableOpacity>
          ) : (
            // 영희(구매자) - QR 스캔 버튼
            <TouchableOpacity
              style={styles.qrScanButton}
              onPress={handleQRScan}
            >
              <QrCode size={20} color={ComponentColors.button.secondary} />
            </TouchableOpacity>
          )}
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
  messageAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
    marginTop: 4,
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
    fontSize: 12,
    marginTop: 6,
    fontWeight: '500',
  },
  myMessageTime: {
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'right',
  },
  otherMessageTime: {
    color: '#8B8B8B',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingBottom: Platform.OS === 'android' ? 20 : 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    minHeight: 60,
  },
  qrButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  qrScanButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#BAE6FD',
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
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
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
    marginRight: 0,
  },
  chatInputStyle: {
    fontSize: 15,
    maxHeight: 100,
    minHeight: 36,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
    borderRadius: 18,
  },
});
