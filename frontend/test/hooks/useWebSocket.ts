import { useEffect, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { ChatMessage, MessageType } from '@/api/chatApi';
import Constants from 'expo-constants';

interface UseWebSocketProps {
  chatRoomId: number;
  userId: number;
  userName: string;
  token: string;
  onMessageReceived?: (message: ChatMessage) => void;
}

export const useWebSocket = ({
  chatRoomId,
  userId,
  userName,
  token,
  onMessageReceived
}: UseWebSocketProps) => {
  const clientRef = useRef<Client | null>(null);
  const onMessageReceivedRef = useRef(onMessageReceived);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // onMessageReceived 콜백을 ref로 관리하여 재연결 방지
  useEffect(() => {
    onMessageReceivedRef.current = onMessageReceived;
  }, [onMessageReceived]);

  // 웹소켓 연결
  useEffect(() => {
    console.log('🔍 [WebSocket DEBUG] 연결 조건 확인:', {
      chatRoomId,
      userId,
      hasToken: !!token,
      token: token?.substring(0, 20) + '...'
    });

    if (!chatRoomId || !userId || !token) {
      console.log('❌ [WebSocket] 연결 조건 미충족:', {
        chatRoomId: !!chatRoomId,
        userId: !!userId,
        token: !!token
      });
      return;
    }

    const apiUrl = Constants.expoConfig?.extra?.apiUrl || 'http://j13b208.p.ssafy.io:8082/api';
    const baseUrl = apiUrl.replace('/api', ''); // /api 제거
    const wsUrl = `${baseUrl}/ws/chat`;

    console.log('🔌 [WebSocket] 연결 시도:', wsUrl);
    console.log('🔌 [WebSocket] 사용자:', userName, '(ID:', userId, ')');

    const client = new Client({
      webSocketFactory: () => new SockJS(wsUrl),
      connectHeaders: {
        Authorization: `Bearer ${token}`
      },
      debug: (str) => {
        console.log('🔌 [WebSocket Debug]:', str);
      },
      onConnect: () => {
        console.log('✅ [WebSocket] 연결 성공');
        setIsConnected(true);
        setConnectionError(null);

        // 채팅방 구독
        client.subscribe(`/topic/chat/${chatRoomId}`, (message) => {
          try {
            const chatMessage: ChatMessage = JSON.parse(message.body);
            console.log('📨 [WebSocket] 메시지 수신:', chatMessage);
            onMessageReceivedRef.current?.(chatMessage);
          } catch (error) {
            console.error('❌ [WebSocket] 메시지 파싱 오류:', error);
          }
        });
      },
      onDisconnect: () => {
        console.log('🔌 [WebSocket] 연결 해제');
        setIsConnected(false);
      },
      onStompError: (frame) => {
        console.error('❌ [WebSocket] STOMP 오류:', frame);
        setConnectionError('웹소켓 연결 오류가 발생했습니다.');
        setIsConnected(false);
      },
      onWebSocketError: (error) => {
        console.error('❌ [WebSocket] WebSocket 오류:', error);
        setConnectionError('웹소켓 연결에 실패했습니다.');
        setIsConnected(false);
      }
    });

    clientRef.current = client;
    client.activate();

    return () => {
      console.log('🔌 [WebSocket] 연결 해제 중...');
      client.deactivate();
      clientRef.current = null;
      setIsConnected(false);
    };
  }, [chatRoomId, userId, token]);

  // 메시지 전송
  const sendMessage = (content: string, messageType: MessageType = MessageType.TEXT) => {
    if (!clientRef.current || !isConnected) {
      console.error('❌ [WebSocket] 연결되지 않음');
      return false;
    }

    const message: Omit<ChatMessage, 'id' | 'createdAt'> = {
      chatRoomId,
      userId,
      userName,
      content,
      messageType
    };

    try {
      clientRef.current.publish({
        destination: `/app/chat.send.${chatRoomId}`,
        body: JSON.stringify(message)
      });
      console.log('📤 [WebSocket] 메시지 전송:', message);
      return true;
    } catch (error) {
      console.error('❌ [WebSocket] 메시지 전송 실패:', error);
      return false;
    }
  };

  // 마지막 읽음 위치 업데이트
  const updateLastRead = (lastReadMessageId: string) => {
    if (!clientRef.current || !isConnected) {
      console.error('❌ [WebSocket] 연결되지 않음');
      return;
    }

    try {
      clientRef.current.publish({
        destination: '/app/chat/last-read',
        body: JSON.stringify({
          chatRoomId,
          lastReadMessageId
        })
      });
      console.log('📍 [WebSocket] 마지막 읽음 위치 업데이트:', lastReadMessageId);
    } catch (error) {
      console.error('❌ [WebSocket] 마지막 읽음 위치 업데이트 실패:', error);
    }
  };

  return {
    isConnected,
    connectionError,
    sendMessage,
    updateLastRead
  };
};
