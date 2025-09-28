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
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Send, QrCode, Scan } from 'lucide-react-native';
import { useUser } from '@/stores/userStore';
import { useAuth } from '@/stores/authStore';
import { ComponentColors } from '@/constants/Theme';
import Header from '@/components/Header';
import Input from '@/components/Input';
import QRScanner from '@/components/QRScanner';
import AppText from '@/components/AppText';
import { useImageUrl } from '@/hooks/useImageUrl';
import {
  getChatMessages,
  getAllUserChatRooms,
  ChatMessage,
  ChatRoomResponse,
  MessageType,
} from '@/api/chatApi';
import { issueReturnQR, scanReturnQR } from '@/api/rental';
import { getItem } from '@/api/itemApi';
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

// 채팅방별 메시지 데이터 (채팅방 ID별로 매핑)
const CHAT_MESSAGES: { [key: string]: Message[] } = {
  // 기본 채팅방 (호환성을 위해)
  '1': [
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
  // 기본 채팅방 2 (호환성을 위해)
  '2': [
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

// 채팅방별 데이터 (채팅방 ID별로 매핑)
const CHAT_ROOM_DATA: { [key: string]: ChatRoomData } = {
  // 기본 채팅방 (호환성을 위해)
  '1': {
    id: '1',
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
  '2': {
    id: '2',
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
  const {
    id,
    postId,
    ownerId,
    ownerName,
    ownerAvatar,
    itemTitle,
    itemImage,
    rentalStatus: urlRentalStatus,
    rentalId: urlRentalId,
    itemStatus: urlItemStatus,
  } = params;
  const router = useRouter();
  const { currentUser } = useUser();

  // 디버깅을 위한 로그 출력
  console.log('🔍 [CHAT-ROOM] 파라미터 정보:', {
    currentUserId: currentUser.id,
    currentUserName: currentUser.name,
    ownerId: ownerId,
    ownerName: ownerName,
    ownerIdInt: parseInt(ownerId as string),
    isOwner: currentUser.id === parseInt(ownerId as string),
  });

  // 아이템 소유자 이름 가져오기 함수
  const getItemOwnerName = () => {
    console.log('🔍 [CHAT] 아이템 소유자 이름 조회:', {
      currentUserId: currentUser.id,
      currentUserIdType: typeof currentUser.id,
      ownerId: ownerId,
      ownerIdType: typeof ownerId,
      parsedOwnerId: parseInt(ownerId as string),
      isOwner: currentUser.id === parseInt(ownerId as string),
      ownerName: ownerName,
      otherUserName: chatRoom?.otherUser.name,
      itemDataOwnerId: itemData?.ownerId,
      itemDataOwnerName: itemData?.ownerName,
    });

    // 아이템 데이터가 있으면 우선 사용
    if (itemData) {
      // 현재 사용자가 아이템 소유자인 경우 (내가 소유자)
      if (currentUser.id === itemData.ownerId) {
        console.log(
          '✅ [CHAT] 현재 사용자가 아이템 소유자 (아이템 데이터 기준)'
        );
        return currentUser.name || '나';
      }

      // 아이템 소유자 이름 사용
      console.log(
        '✅ [CHAT] 아이템 데이터에서 소유자 이름 사용:',
        itemData.ownerName
      );
      return itemData.ownerName;
    }

    // 아이템 데이터가 없으면 기존 로직 사용
    // 현재 사용자가 아이템 소유자인 경우 (내가 소유자)
    if (currentUser.id === parseInt(ownerId as string)) {
      console.log('✅ [CHAT] 현재 사용자가 아이템 소유자');
      return currentUser.name || '나';
    }

    // 상대방이 아이템 소유자인 경우
    // 1. ownerName 파라미터 우선 사용 (하지만 "미로드" 같은 잘못된 값 제외)
    if (ownerName && ownerName !== '사용자' && ownerName !== '미로드') {
      console.log('✅ [CHAT] ownerName 파라미터 사용:', ownerName);
      return ownerName;
    }

    // 2. 채팅방에서 소유자 찾기 (otherUser가 소유자인 경우)
    if (chatRoom?.otherUser.name) {
      console.log('✅ [CHAT] otherUser 이름 사용:', chatRoom.otherUser.name);
      return chatRoom.otherUser.name;
    }

    // 3. fallback
    console.log('⚠️ [CHAT] fallback 사용');
    return '소유자';
  };
  const { accessToken } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [chatRoom, setChatRoom] = useState<ChatRoomData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [rentalStatus, setRentalStatus] = useState<
    'none' | 'active' | 'returned'
  >(() => {
    console.log('🔄 [CHAT-ROOM] 렌탈 상태 초기화:', {
      urlRentalStatus,
      urlItemStatus,
    });

    // URL 파라미터로 전달된 렌탈 상태가 있으면 사용
    if (urlRentalStatus) {
      console.log('✅ [CHAT-ROOM] URL 렌탈 상태 사용:', urlRentalStatus);
      return urlRentalStatus as 'none' | 'active' | 'returned';
    }
    // 아이템 상태가 RENTED이면 active로 설정
    if (urlItemStatus === 'RENTED') {
      console.log('✅ [CHAT-ROOM] 아이템 상태 RENTED → active 설정');
      return 'active';
    }
    console.log('ℹ️ [CHAT-ROOM] 기본 상태 none 사용');
    return 'none';
  });
  const [rentalId, setRentalId] = useState<string | null>(
    (urlRentalId as string) || null
  );
  const [itemData, setItemData] = useState<any>(null);

  // 아이템 이미지 URL 발급
  const { imageUrl: itemImageUrl, loading: itemImageLoading } = useImageUrl(
    chatRoom?.itemImage
  );
  const flatListRef = useRef<FlatList>(null);

  const chatRoomId = parseInt(id as string);

  // 웹소켓 연결
  const {
    isConnected,
    connectionError,
    sendMessage,
    updateLastRead,
    sendLastRead,
  } = useWebSocket({
    chatRoomId,
    userId: currentUser.id || 0,
    userName: currentUser.name || '사용자',
    token: accessToken || '',
    onMessageReceived: (message: ChatMessage) => {
      console.log('📨 [CHAT] WebSocket으로 메시지 수신:', message);
      console.log('📨 [CHAT] 현재 메시지 수:', messages.length);

      setMessages((prev) => {
        console.log('📨 [CHAT] 이전 메시지 수:', prev.length);
        console.log(
          '📨 [CHAT] 이전 메시지 목록:',
          prev.map((m) => ({ id: m.id, content: m.content.substring(0, 20) }))
        );

        // 동일한 메시지가 이미 있는지 확인 (중복 방지)
        const isDuplicate = prev.some((m) => m.id === message.id);
        if (isDuplicate) {
          console.log('📨 [CHAT] 중복 메시지 무시:', message.id);
          return prev;
        }

        // 같은 내용의 임시 메시지가 있으면 제거
        const currentUserId = parseInt(message.userId.toString());
        const filteredPrev = prev.filter((m) => {
          const isTemp = m.id.startsWith('temp-');
          const isSameUser = parseInt(m.userId.toString()) === currentUserId;
          const isSameContent = m.content === message.content;

          if (isTemp && isSameUser && isSameContent) {
            console.log('📨 [CHAT] 임시 메시지 제거:', m.id);
            return false;
          }
          return true;
        });

        const newMessages = [...filteredPrev, message];

        console.log(
          '📨 [CHAT] 임시 메시지 제거 후:',
          filteredPrev.length,
          '개'
        );
        console.log('📨 [CHAT] 새 메시지 수:', newMessages.length);
        console.log(
          '📨 [CHAT] 새 메시지 목록:',
          newMessages.map((m) => ({
            id: m.id,
            content: m.content.substring(0, 20),
            isTemp: m.id.startsWith('temp-'),
          }))
        );
        return newMessages;
      });

      // 새 메시지가 도착하면 하단으로 스크롤
      setTimeout(() => {
        console.log('📨 [CHAT] 메시지 추가 후 스크롤 시도');
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    },
  });

  // 디버깅: 웹소켓 연결 상태 및 사용자 정보 로그
  useEffect(() => {
    console.log('🔍 [CHAT DEBUG] 웹소켓 연결 상태:', isConnected);
    console.log('🔍 [CHAT DEBUG] 사용자 ID:', currentUser.id);
    console.log('🔍 [CHAT DEBUG] 사용자 이름:', currentUser.name);
    console.log('🔍 [CHAT DEBUG] 토큰 존재:', !!accessToken);
    console.log('🔍 [CHAT DEBUG] 토큰 길이:', accessToken?.length);
    console.log('🔍 [CHAT DEBUG] 채팅방 ID:', chatRoomId);
    console.log('🔍 [CHAT DEBUG] 연결 에러:', connectionError);
  }, [
    isConnected,
    currentUser.id,
    currentUser.name,
    accessToken,
    chatRoomId,
    connectionError,
  ]);

  // 메시지 배열 변경 모니터링
  useEffect(() => {
    console.log('📋 [CHAT] 메시지 배열 변경됨:', messages.length, '개');
    console.log(
      '📋 [CHAT] 메시지 목록:',
      messages.map((m) => ({
        id: m.id,
        userId: m.userId,
        content: m.content.substring(0, 20) + '...',
        createdAt: m.createdAt,
      }))
    );
  }, [messages]);

  // 채팅방 정보 로드 함수
  const fetchChatRoomInfo = async () => {
    try {
      console.log('🔍 [CHAT] 채팅방 정보 조회 시작');
      const chatRooms = await getAllUserChatRooms();
      const currentChatRoom = chatRooms.find(
        (room) => room.chatRoomId === chatRoomId
      );
      if (currentChatRoom) {
        console.log('✅ [CHAT] 채팅방 정보 찾음:', currentChatRoom);
        setChatRoom({
          id: currentChatRoom.chatRoomId.toString(),
          otherUser: {
            name: currentChatRoom.otherUserName,
            avatar: currentChatRoom.opponentProfileImageUrl,
          },
          itemTitle: currentChatRoom.chatRoomName,
          itemImage: currentChatRoom.itemImageUrl,
          isRenting: false,
        });

        // 아이템 정보 조회해서 소유자 정보 가져오기
        console.log('🔍 [CHAT] 아이템 소유자 정보 조회 필요');
        try {
          const fetchedItemData = await getItem(currentChatRoom.itemId);
          console.log('✅ [CHAT] 아이템 정보 조회 성공:', fetchedItemData);
          console.log(
            '🔄 [CHAT] ownerName 업데이트:',
            fetchedItemData.ownerName
          );
          setItemData(fetchedItemData);
        } catch (error) {
          console.warn('⚠️ [CHAT] 아이템 정보 조회 실패:', error);
        }

        // 서버에서 받은 렌탈 상태 설정 (URL 파라미터보다 우선)
        if (currentChatRoom.rentalStatus) {
          console.log(
            '🔄 [CHAT] 서버에서 렌탈 상태 조회:',
            currentChatRoom.rentalStatus
          );
          setRentalStatus(currentChatRoom.rentalStatus);
        }
        if (currentChatRoom.rentalId) {
          console.log(
            '🆔 [CHAT] 서버에서 렌탈 ID 조회:',
            currentChatRoom.rentalId
          );
          setRentalId(currentChatRoom.rentalId.toString());
        }
      } else {
        // 서버에서 채팅방 정보를 찾을 수 없을 때 URL 파라미터 사용
        if (urlRentalStatus) {
          console.log(
            '🔄 [CHAT] URL 파라미터에서 렌탈 상태 사용:',
            urlRentalStatus
          );
          setRentalStatus(urlRentalStatus as 'none' | 'active' | 'returned');
        }
        if (urlRentalId) {
          console.log('🆔 [CHAT] URL 파라미터에서 렌탈 ID 사용:', urlRentalId);
          setRentalId(urlRentalId as string);
        }

        console.log('⚠️ [CHAT] 채팅방 정보를 찾을 수 없음, 파라미터 사용');
        // 파라미터로 전달받은 정보 사용 (fallback)
        if (ownerName && itemTitle) {
          setChatRoom({
            id: id as string,
            otherUser: {
              name: ownerName as string,
              avatar: (ownerAvatar as string) || '',
            },
            itemTitle: itemTitle as string,
            itemImage: (itemImage as string) || '',
            isRenting: false,
          });
        } else {
          // 샘플 데이터 사용 (최후 fallback)
          const existingChatRoom = CHAT_ROOM_DATA[id as string];
          if (existingChatRoom) {
            console.log('📋 [CHAT] 샘플 채팅방 데이터 로드');
            setChatRoom(existingChatRoom);
          }
        }
      }
    } catch (error) {
      console.error('❌ [CHAT] 채팅방 정보 조회 실패:', error);
      // 에러 시 파라미터나 샘플 데이터 사용
      if (ownerName && itemTitle) {
        setChatRoom({
          id: id as string,
          otherUser: {
            name: ownerName as string,
            avatar: (ownerAvatar as string) || '',
          },
          itemTitle: itemTitle as string,
          itemImage: (itemImage as string) || '',
          isRenting: false,
        });
      } else {
        const existingChatRoom = CHAT_ROOM_DATA[id as string];
        if (existingChatRoom) {
          setChatRoom(existingChatRoom);
        }
      }
    }
  };

  useEffect(() => {
    console.log('🔄 [CHAT] useEffect 실행 - 채팅방 ID:', id);

    // 채팅방 정보와 메시지를 병렬로 로드
    Promise.all([fetchChatRoomInfo(), fetchChatMessages()]).finally(() => {
      setLoading(false);
    });
  }, [id]);

  // 채팅방 나갈 때 마지막 읽음 처리
  useFocusEffect(
    React.useCallback(() => {
      return () => {
        // 페이지를 벗어날 때 (채팅방을 나갈 때)
        if (messages.length > 0 && sendLastRead) {
          // 실제 서버 메시지만 필터링 (샘플 메시지 제외)
          console.log(
            '🔍 [CHAT] 필터링 전 전체 메시지:',
            messages.map((msg) => ({
              id: msg.id,
              content: msg.content.substring(0, 15),
              userId: msg.userId,
              createdAt: msg.createdAt,
            }))
          );

          const realMessages = messages
            .filter((msg) => {
              // 임시 메시지 제외
              if (msg.id.startsWith('temp-')) {
                console.log(
                  '🚫 [CHAT] 임시 메시지 제외:',
                  msg.id,
                  msg.content.substring(0, 15)
                );
                return false;
              }

              // 샘플 메시지 제외 (chatRoomId-숫자 형태)
              if (msg.id.includes(`${chatRoomId}-`)) {
                console.log(
                  '🚫 [CHAT] 샘플 메시지 제외:',
                  msg.id,
                  msg.content.substring(0, 15)
                );
                return false;
              }

              // 숫자로만 구성된 실제 서버 메시지 ID만 허용
              // 큰 숫자 ID를 위해 문자열 패턴으로 검증
              const isNumericString = /^\d+$/.test(msg.id);
              const messageId = parseInt(msg.id);
              const isValid =
                isNumericString && !isNaN(messageId) && messageId > 0;

              if (!isValid) {
                console.log('🚫 [CHAT] 유효하지 않은 메시지 ID:', {
                  id: msg.id,
                  content: msg.content.substring(0, 15),
                  messageId,
                  isNumericString,
                  isNaN: isNaN(messageId),
                  isPositive: messageId > 0,
                });
              } else {
                console.log(
                  '✅ [CHAT] 유효한 서버 메시지:',
                  msg.id,
                  msg.content.substring(0, 15)
                );
              }

              return isValid;
            })
            .sort((a, b) => {
              // createdAt 기준으로 시간순 정렬 (오래된 것부터)
              return (
                new Date(a.createdAt).getTime() -
                new Date(b.createdAt).getTime()
              );
            });

          if (realMessages.length > 0) {
            const lastRealMessage = realMessages[realMessages.length - 1];
            // 큰 숫자 ID를 위해 문자열로 처리
            const lastMessageIdStr = lastRealMessage.id;
            const lastMessageId = parseInt(lastMessageIdStr);

            console.log('🚪 [CHAT] 채팅방 나가기 - 실제 메시지만 필터링:', {
              totalMessages: messages.length,
              realMessages: realMessages.length,
              lastRealMessageId: lastMessageId,
              lastRealMessage: lastRealMessage.content.substring(0, 30),
              lastRealMessageTime: lastRealMessage.createdAt,
            });

            // 실제 메시지들의 ID와 시간 순서 확인
            console.log(
              '🔍 [CHAT] 실제 메시지들 (시간순 정렬됨):',
              realMessages.map((msg) => ({
                id: msg.id,
                content: msg.content.substring(0, 20),
                createdAt: msg.createdAt,
                time: new Date(msg.createdAt).getTime(),
              }))
            );

            if (!isNaN(lastMessageId) && lastMessageId > 0) {
              console.log(
                '🚪 [CHAT] 채팅방 나가기 - 마지막 읽음 처리 준비:',
                lastMessageIdStr
              );
              // useWebSocket에서 연결 해제 전 자동 처리 (문자열로 전달)
              sendLastRead(lastMessageIdStr);
            }
          } else {
            console.log(
              '⚠️ [CHAT] 실제 서버 메시지가 없어 마지막 읽음 처리 스킵'
            );
          }
        }
      };
    }, [messages, sendLastRead, chatRoomId])
  );

  useEffect(() => {
    console.log('chatRoom: -----------------------------');
    console.log(chatRoom);
  }, [chatRoom]);

  const fetchChatMessages = async () => {
    console.log('📨 [CHAT] 메시지 로드 시작 - chatRoomId:', chatRoomId);

    if (!chatRoomId || isNaN(chatRoomId)) {
      console.log('❌ [CHAT] 유효하지 않은 채팅방 ID:', chatRoomId);
      setLoading(false);
      return;
    }

    setLoading(true);
    console.log('⏳ [CHAT] 메시지 로딩 시작');

    try {
      console.log('🌐 [CHAT] API 호출 - getChatMessages');

      // 실제 API 호출 시도
      const response = await getChatMessages(chatRoomId);
      console.log('✅ [CHAT] API 응답 성공:', response);

      if (response && response.messages && Array.isArray(response.messages)) {
        console.log(
          '📨 [CHAT] 받은 메시지들 (백엔드 원본 순서):',
          response.messages.map((m) => ({
            id: m.id,
            content: m.content.substring(0, 20),
            userId: m.userId,
            createdAt: m.createdAt,
          }))
        );

        // 백엔드에서 내림차순(최신순)으로 받은 메시지를 오름차순(시간순)으로 정렬
        const sortedMessages = [...response.messages].sort((a, b) => {
          // createdAt 또는 id로 정렬 (오래된 메시지가 먼저 오도록)
          const timeA = new Date(a.createdAt).getTime();
          const timeB = new Date(b.createdAt).getTime();
          return timeA - timeB;
        });

        console.log(
          '📨 [CHAT] 정렬된 메시지들 (시간순):',
          sortedMessages.map((m) => ({
            id: m.id,
            content: m.content.substring(0, 20),
            createdAt: m.createdAt,
          }))
        );

        setMessages(sortedMessages);
        console.log(
          '📨 [CHAT] 메시지 목록 설정 완료:',
          sortedMessages.length,
          '개'
        );
      } else {
        console.log('⚠️ [CHAT] 메시지 데이터가 없거나 잘못된 형식:', response);
        // 빈 응답이면 샘플 메시지 로드
        loadSampleMessages();
      }
    } catch (error: any) {
      console.error('❌ [CHAT] 메시지 목록 조회 실패:', error);
      console.error('❌ [CHAT] 에러 메시지:', error.message);
      console.error('❌ [CHAT] 에러 응답:', error.response?.data);

      // API 실패시 샘플 메시지 로드 (개발/테스트용)
      console.log('🔄 [CHAT] API 실패로 샘플 메시지 로드');
      loadSampleMessages();
    } finally {
      setLoading(false);
      console.log('🏁 [CHAT] 메시지 로딩 완료');
    }
  };

  // 샘플 메시지 로드 함수
  const loadSampleMessages = () => {
    const chatRoomIdStr = chatRoomId.toString();
    let sampleMessages = CHAT_MESSAGES[chatRoomIdStr];

    // 채팅방 ID로 찾을 수 없으면 기본값 사용
    if (!sampleMessages) {
      sampleMessages = CHAT_MESSAGES['1']; // 기본적으로 첫 번째 채팅방 메시지 사용
    }

    if (sampleMessages && sampleMessages.length > 0) {
      // 샘플 메시지를 ChatMessage 형태로 변환 (시간순으로 정렬되도록)
      const currentUserId = currentUser.id || 1;
      const otherUserId = currentUserId === 1 ? 2 : 1; // 현재 사용자가 1번이면 상대방은 2번, 아니면 1번

      const convertedMessages: ChatMessage[] = sampleMessages.map(
        (msg, index) => ({
          id: `${chatRoomId}-${index + 1}`,
          chatRoomId: chatRoomId,
          userId: msg.isMe ? currentUserId : otherUserId,
          userName: msg.isMe
            ? currentUser.name || '나'
            : chatRoom?.otherUser.name || '상대방',
          content: msg.text,
          messageType: MessageType.TEXT,
          // 오래된 메시지가 먼저 오도록 시간 계산 (index가 작을수록 더 오래된 시간)
          createdAt: new Date(
            Date.now() - (sampleMessages.length - index - 1) * 60000
          ).toISOString(),
        })
      );

      setMessages(convertedMessages);
      console.log(
        '📨 [CHAT] 샘플 메시지 로드 완료:',
        convertedMessages.length,
        '개'
      );
      console.log('📨 [CHAT] 현재 사용자 ID:', currentUserId);
      console.log('📨 [CHAT] 상대방 사용자 ID:', otherUserId);
      console.log(
        '📨 [CHAT] 로드된 메시지들:',
        convertedMessages.map((m) => ({
          id: m.id,
          content: m.content.substring(0, 30),
          userId: m.userId,
          isMe: m.userId === currentUserId,
          originalIsMe: sampleMessages[convertedMessages.indexOf(m)]?.isMe,
        }))
      );

      // 메시지 로드 후 하단으로 스크롤
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } else {
      console.log('📨 [CHAT] 샘플 메시지가 없어서 빈 배열 설정');
      setMessages([]);
    }
  };

  const handleSendMessage = () => {
    const messageContent = inputText.trim();

    console.log('🔍 [CHAT DEBUG] 메시지 전송 시도:', {
      messageContent,
      isConnected,
      chatRoomId,
      userId: currentUser.id || 0,
      userName: currentUser.name || '사용자',
      accessToken: accessToken ? 'exists' : 'missing',
    });
    console.log('🔍 [CHAT DEBUG] 채팅방 ID:', chatRoomId);

    if (messageContent === '') {
      console.log('❌ [CHAT DEBUG] 빈 메시지');
      return;
    }

    if (!isConnected) {
      console.log('❌ [CHAT DEBUG] 웹소켓 연결되지 않음');
      Alert.alert(
        '연결 오류',
        connectionError ||
          '채팅 서버에 연결되지 않았습니다. 잠시 후 다시 시도해주세요.'
      );
      return;
    }

    // 입력창 먼저 비우기 (사용자 경험 개선)
    setInputText('');

    // 임시 메시지 생성 (즉시 UI에 표시)
    const tempMessage: ChatMessage = {
      id: `temp-${Date.now()}`,
      chatRoomId: chatRoomId,
      userId: currentUser.id || 0,
      userName: currentUser.name || '사용자',
      content: messageContent,
      messageType: MessageType.TEXT,
      createdAt: new Date().toISOString(),
    };

    // 임시 메시지를 먼저 추가
    setMessages((prev) => {
      const newMessages = [...prev, tempMessage];
      console.log('📤 [CHAT] 임시 메시지 추가:', newMessages.length, '개');
      return newMessages;
    });

    console.log('✅ [CHAT] 임시 메시지 추가 완료');

    // WebSocket으로 메시지 전송
    const success = sendMessage(messageContent, MessageType.TEXT);
    console.log('🔍 [CHAT DEBUG] 메시지 전송 결과:', success);

    if (success) {
      console.log('✅ [CHAT] 메시지 전송 성공');

      // 메시지 전송 후 하단으로 스크롤
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    } else {
      console.log('❌ [CHAT DEBUG] 메시지 전송 실패');
      // 전송 실패 시 임시 메시지 제거하고 입력창 복원
      setMessages((prev) => prev.filter((m) => m.id !== tempMessage.id));
      setInputText(messageContent); // 메시지 내용 복원
      Alert.alert(
        '전송 실패',
        '메시지 전송에 실패했습니다. 네트워크 연결을 확인하고 다시 시도해주세요.'
      );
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

  // QR 스캔 핸들러 (구매자용)
  const handleQRScan = () => {
    console.log('📱 [CHAT] QR 스캔 버튼 클릭 - 카메라 열기');
    setShowQRScanner(true);
  };

  // QR 스캔 성공 핸들러
  const handleQRScanSuccess = (qrData: string) => {
    console.log('✅ [CHAT] QR 스캔 성공:', qrData);

    // QR 데이터에서 토큰 추출 (daeyo://qr?token=xxx 형태)
    try {
      const url = new URL(qrData);

      if (
        url.protocol === 'daeyo:' &&
        (url.pathname === '/qr' || url.pathname === '')
      ) {
        const token = url.searchParams.get('token');

        if (token) {
          console.log('📱 [CHAT] QR 토큰 추출 성공:', token);

          // QR 렌탈 페이지로 이동 (토큰과 함께)
          router.push({
            pathname: '/qr-rental',
            params: {
              qrToken: token,
              postId: postId,
              itemTitle: chatRoom?.itemTitle || itemTitle,
              itemImage: chatRoom?.itemImage || itemImage,
              ownerName: chatRoom?.otherUser.name || ownerName,
              chatRoomId: id,
            },
          });
        } else {
          throw new Error('토큰이 없습니다');
        }
      } else {
        throw new Error(
          `잘못된 QR 형식입니다. protocol: ${url.protocol}, pathname: ${url.pathname}`
        );
      }
    } catch (error) {
      console.error('❌ [CHAT] QR 데이터 파싱 실패:', error);
      Alert.alert(
        'QR 스캔 실패',
        '유효하지 않은 QR 코드입니다. 올바른 대여 QR 코드를 스캔해주세요.',
        [{ text: '확인' }]
      );
    }
  };

  // QR 스캐너 닫기 핸들러
  const handleQRScannerClose = () => {
    console.log('📱 [CHAT] QR 스캐너 닫기');
    setShowQRScanner(false);
  };

  // 반납용 QR 생성 핸들러 (빌려주는 사람)
  const handleQRReturn = async () => {
    try {
      console.log('🔄 [CHAT] 반납용 QR 생성 시작');

      if (!postId) {
        Alert.alert('오류', '아이템 ID가 없습니다.');
        return;
      }

      const response = await issueReturnQR({
        itemId: parseInt(postId as string),
      });

      console.log('✅ [CHAT] 반납용 QR 생성 성공:', response);

      // QR Return 페이지로 이동
      router.push({
        pathname: '/qr-return',
        params: {
          postId: postId,
          itemTitle: chatRoom?.itemTitle || itemTitle,
          itemImage: chatRoom?.itemImage || itemImage,
          ownerName: chatRoom?.otherUser.name || ownerName,
          chatRoomId: id,
          qrToken: response.data.qrUrl,
          rentalId: rentalId,
        },
      });
    } catch (error) {
      console.error('❌ [CHAT] 반납용 QR 생성 실패:', error);
      Alert.alert(
        'QR 생성 실패',
        '반납용 QR 생성 중 오류가 발생했습니다. 다시 시도해주세요.',
        [{ text: '확인' }]
      );
    }
  };

  // 반납용 QR 스캔 핸들러 (빌리는 사람)
  const handleQRReturnScan = () => {
    console.log('📱 [CHAT] 반납용 QR 스캔 시작');
    setShowQRScanner(true);
  };

  // 반납용 QR 스캔 성공 핸들러
  const handleQRReturnScanSuccess = async (qrData: string) => {
    try {
      console.log('✅ [CHAT] 반납용 QR 스캔 성공:', qrData);

      // QR URL에서 토큰 추출
      const url = new URL(qrData);
      if (url.protocol === 'daeyo:' && url.pathname === '/qr') {
        const token = url.searchParams.get('token');

        if (token) {
          console.log('📱 [CHAT] 반납용 QR 토큰 추출 성공:', token);

          // 반납 QR 스캔 API 호출
          const response = await scanReturnQR({ token });
          console.log('✅ [CHAT] 반납 처리 완료:', response);

          // 렌탈 상태를 반납 완료로 변경
          setRentalStatus('returned');

          Alert.alert('반납 완료', '물건 반납이 완료되었습니다.', [
            { text: '확인' },
          ]);
        } else {
          throw new Error('토큰이 없습니다');
        }
      } else {
        throw new Error('잘못된 QR 형식입니다');
      }
    } catch (error) {
      console.error('❌ [CHAT] 반납용 QR 스캔 실패:', error);
      Alert.alert(
        'QR 스캔 실패',
        '유효하지 않은 반납 QR 코드입니다. 올바른 반납 QR 코드를 스캔해주세요.',
        [{ text: '확인' }]
      );
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const currentUserId = currentUser.id || 0;
    const isMe = item.userId === currentUserId;

    console.log('💬 [CHAT] 메시지 렌더링:', {
      messageId: item.id,
      messageUserId: item.userId,
      currentUserId: currentUserId,
      isMe: isMe,
      content: item.content.substring(0, 20) + '...',
    });
    return (
      <View
        style={[
          styles.messageContainer,
          isMe ? styles.myMessage : styles.otherMessage,
        ]}
      >
        {!isMe && (
          <>
            {chatRoom?.otherUser.avatar ? (
              <Image
                source={{ uri: chatRoom.otherUser.avatar }}
                style={styles.otherUserAvatarImage}
              />
            ) : (
              <View style={styles.otherUserAvatar}>
                <Text style={styles.avatarText}>
                  {item.userName.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
          </>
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
          currentUser.id === parseInt(ownerId as string)
            ? `${chatRoom?.otherUser.name} (빌리는 사람)`
            : chatRoom?.otherUser.name
        }
        showBack
      />

      {/* 아이템 정보 카드 */}
      {chatRoom && (
        <View style={styles.itemInfoCard}>
          {itemImageUrl ? (
            <Image source={{ uri: itemImageUrl }} style={styles.itemImage} />
          ) : (
            <View style={[styles.itemImage, styles.itemImagePlaceholder]}>
              {itemImageLoading ? (
                <Text style={styles.itemImagePlaceholderText}>...</Text>
              ) : (
                <Text style={styles.itemImagePlaceholderText}>📷</Text>
              )}
            </View>
          )}
          <View style={styles.itemInfo}>
            <Text style={styles.itemTitle} numberOfLines={1}>
              {chatRoom.itemTitle}
            </Text>
            <Text style={styles.itemSubtitle}>
              {currentUser.id === parseInt(ownerId as string)
                ? '내 물건 (빌려주는 사람)'
                : `${getItemOwnerName()}님의 물건 (빌려주는 사람)`}
            </Text>
          </View>
        </View>
      )}

      {/* 메시지 목록 */}
      <KeyboardAvoidingView
        style={styles.contentContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item, index) => item.id || `message-${index}`}
          renderItem={renderMessage}
          style={styles.messagesList}
          contentContainerStyle={[
            styles.messagesContent,
            messages.length === 0 && styles.emptyMessagesContent,
          ]}
          ListEmptyComponent={
            <View style={styles.emptyMessageContainer}>
              <Text style={styles.emptyMessageText}>
                첫 메시지를 보내보세요! 👋
              </Text>
            </View>
          }
          onContentSizeChange={() => {
            console.log(
              '📏 [CHAT] FlatList 크기 변경 - 메시지 수:',
              messages.length
            );
            flatListRef.current?.scrollToEnd({ animated: true });
          }}
          extraData={messages} // 메시지 배열 변경 시 리렌더링 강제
        />

        {/* 입력창 - 모든 사용자가 메시지를 보낼 수 있음 */}
        <View style={styles.inputContainer}>
          {/* 렌탈 상태에 따라 다른 QR 버튼 표시 */}
          {(() => {
            console.log('🔍 [CHAT] QR 버튼 표시 로직:', {
              rentalStatus,
              currentUserId: currentUser.id,
              ownerId: ownerId,
              parsedOwnerId: parseInt(ownerId as string),
              isOwner: currentUser.id === parseInt(ownerId as string),
              itemDataOwnerId: itemData?.ownerId,
              isOwnerByItemData: itemData
                ? currentUser.id === itemData.ownerId
                : false,
            });
            return null;
          })()}
          {rentalStatus === 'none' ? (
            // 렌탈 전 - 대여 계약용 QR
            (
              itemData
                ? currentUser.id === itemData.ownerId
                : currentUser.id === parseInt(ownerId as string)
            ) ? (
              // 아이템 소유자(빌려주는 사람) - 대여용 QR 생성 버튼
              <TouchableOpacity
                style={styles.qrButton}
                onPress={handleQRPayment}
              >
                <QrCode size={20} color="#FFFFFF" />
              </TouchableOpacity>
            ) : (
              // 빌리는 사람 - 대여용 QR 스캔 버튼
              <TouchableOpacity
                style={styles.qrScanButton}
                onPress={handleQRScan}
              >
                <Scan size={20} color="#FFFFFF" />
              </TouchableOpacity>
            )
          ) : rentalStatus === 'active' ? (
            // 렌탈 중 - 반납용 QR
            (
              itemData
                ? currentUser.id === itemData.ownerId
                : currentUser.id === parseInt(ownerId as string)
            ) ? (
              // 아이템 소유자(빌려주는 사람) - 반납용 QR 생성 버튼
              <TouchableOpacity
                style={styles.qrReturnButton}
                onPress={handleQRReturn}
              >
                <QrCode size={20} color="#FFFFFF" />
              </TouchableOpacity>
            ) : (
              // 빌리는 사람 - 반납용 QR 스캔 버튼
              <TouchableOpacity
                style={styles.qrReturnScanButton}
                onPress={handleQRReturnScan}
              >
                <Scan size={20} color="#FFFFFF" />
              </TouchableOpacity>
            )
          ) : // 반납 완료 - 버튼 숨김
          null}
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
            editable={true} // 명시적으로 편집 가능하도록 설정
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              inputText.trim()
                ? styles.sendButtonActive
                : styles.sendButtonInactive,
            ]}
            onPress={handleSendMessage}
            disabled={!inputText.trim() || !isConnected} // 웹소켓 연결 상태만 확인
          >
            <Send
              size={20}
              color={inputText.trim() && isConnected ? 'white' : '#9CA3AF'}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* QR 스캐너 모달 */}
      <QRScanner
        visible={showQRScanner}
        onClose={handleQRScannerClose}
        onScan={
          rentalStatus === 'active'
            ? handleQRReturnScanSuccess
            : handleQRScanSuccess
        }
        title={rentalStatus === 'active' ? '반납 QR 스캔' : '대여 QR 스캔'}
        subtitle={
          rentalStatus === 'active'
            ? '빌려주는 사람이 생성한 반납 QR 코드를 스캔해주세요'
            : '빌려주는 사람이 생성한 QR 코드를 스캔해주세요'
        }
        isReturn={rentalStatus === 'active'}
      />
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
  // 새로운 헤더 스타일 (프로필 이미지가 왼쪽)
  headerUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerAvatarLeft: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  headerAvatarPlaceholderLeft: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: ComponentColors.button.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  headerAvatarTextLeft: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  // 기존 헤더 스타일 (호환성 유지)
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
  otherUserAvatarImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
    marginTop: 4,
  },
  avatarText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  // 아이템 정보 카드 스타일
  itemInfoCard: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    alignItems: 'center',
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  itemImagePlaceholder: {
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemImagePlaceholderText: {
    fontSize: 20,
    color: '#9CA3AF',
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  itemSubtitle: {
    fontSize: 14,
    color: '#6B7280',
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
    backgroundColor: '#2563EB', // 진한 파란색
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#1D4ED8',
    shadowColor: '#2563EB',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  qrScanButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#2563EB', // 진한 파란색
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#1D4ED8',
    shadowColor: '#2563EB',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  qrReturnButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#EF4444', // 빨간색
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#DC2626',
    shadowColor: '#EF4444',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  qrReturnScanButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#EF4444', // 빨간색
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#DC2626',
    shadowColor: '#EF4444',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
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
