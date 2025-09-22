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
  onMessageReceived,
}: UseWebSocketProps) => {
  const clientRef = useRef<Client | null>(null);
  const onMessageReceivedRef = useRef(onMessageReceived);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // onMessageReceived 콜백을 ref로 관리하여 재연결 방지
  useEffect(() => {
    onMessageReceivedRef.current = onMessageReceived;
  }, [onMessageReceived]);

  // 마지막 읽음 처리를 위한 ref (문자열로 저장하여 정밀도 보장)
  const lastMessageIdRef = useRef<string | null>(null);

  // 웹소켓 연결
  useEffect(() => {
    console.log('🔍 [WebSocket DEBUG] 연결 조건 확인:', {
      chatRoomId,
      userId,
      hasToken: !!token,
      token: token?.substring(0, 20) + '...',
    });

    if (!chatRoomId || !userId || !token) {
      console.log('❌ [WebSocket] 연결 조건 미충족:', {
        chatRoomId: !!chatRoomId,
        userId: !!userId,
        token: !!token,
      });
      setConnectionError('연결에 필요한 정보가 부족합니다.');
      return;
    }

    const apiUrl =
      Constants.expoConfig?.extra?.apiUrl ||
      'http://j13b208.p.ssafy.io:8082/api';
    const baseUrl = apiUrl.replace('/api', ''); // /api 제거
    const wsUrl = `${baseUrl}/ws/chat`;

    console.log('🔌 [WebSocket] 연결 시도:', wsUrl);
    console.log('🔌 [WebSocket] 사용자:', userName, '(ID:', userId, ')');

    const client = new Client({
      webSocketFactory: () => new SockJS(wsUrl),
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      debug: (str) => {
        console.log('🔌 [WebSocket Debug]:', str);
      },
      reconnectDelay: 5000, // 5초 후 재연결 시도
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        console.log('✅ [WebSocket] 연결 성공');
        setIsConnected(true);
        setConnectionError(null);

        // 채팅방 구독
        const subscription = client.subscribe(
          `/topic/chat/${chatRoomId}`,
          (message) => {
            try {
              console.log('📨 [WebSocket] 원본 메시지 수신:', message.body);
              const chatMessage: ChatMessage = JSON.parse(message.body);
              console.log('📨 [WebSocket] 파싱된 메시지:', chatMessage);
              onMessageReceivedRef.current?.(chatMessage);
            } catch (error) {
              console.error('❌ [WebSocket] 메시지 파싱 오류:', error);
              console.error('❌ [WebSocket] 원본 메시지:', message.body);
            }
          }
        );
        console.log('🔔 [WebSocket] 구독 완료:', `/topic/chat/${chatRoomId}`);
      },
      onDisconnect: () => {
        console.log('🔌 [WebSocket] 연결 해제');
        setIsConnected(false);
      },
      onStompError: (frame) => {
        console.error('❌ [WebSocket] STOMP 오류:', frame);
        setConnectionError(
          `웹소켓 STOMP 오류: ${frame.headers.message || '알 수 없는 오류'}`
        );
        setIsConnected(false);
      },
      onWebSocketError: (error) => {
        console.error('❌ [WebSocket] WebSocket 오류:', error);
        setConnectionError(
          '웹소켓 연결에 실패했습니다. 네트워크를 확인해주세요.'
        );
        setIsConnected(false);
      },
    });

    clientRef.current = client;
    client.activate();

    return () => {
      console.log('🔌 [WebSocket] 연결 해제 시작...');

      // 연결 해제 전에 마지막 읽음 처리 시도
      if (lastMessageIdRef.current && client && client.connected) {
        // 문자열 ID를 BigInt로 변환하여 정밀도 보장
        const messageIdStr = lastMessageIdRef.current;
        // 문자열이 숫자 형태인지만 검증
        if (/^\d+$/.test(messageIdStr)) {
          console.log(
            '📍 [WebSocket] 연결 해제 전 마지막 읽음 처리:',
            messageIdStr
          );
          client.publish({
            destination: '/app/chat/last-read',
            body: JSON.stringify({
              chatRoomId,
              lastReadMessageId: messageIdStr, // 문자열 그대로 전송
            }),
          });
          console.log('✅ [WebSocket] 연결 해제 전 마지막 읽음 처리 완료');
        } else {
          console.warn(
            '⚠️ [WebSocket] 연결 해제 시 유효하지 않은 메시지 ID 형태:',
            messageIdStr
          );
        }
      }

      // 짧은 지연 후 연결 해제
      setTimeout(() => {
        console.log('🔌 [WebSocket] 연결 해제 중...');
        client.deactivate();
        clientRef.current = null;
        setIsConnected(false);
      }, 50);
    };
  }, [chatRoomId, userId, token]);

  // 메시지 전송
  const sendMessage = (
    content: string,
    messageType: MessageType = MessageType.TEXT
  ) => {
    console.log('📤 [WebSocket] sendMessage 호출됨:', {
      content: content.substring(0, 50),
      messageType,
      isConnected,
      hasClient: !!clientRef.current,
      chatRoomId,
      userId,
      userName,
    });
    console.log('📤 [WebSocket] 전송할 채팅방 ID:', chatRoomId);

    if (!clientRef.current) {
      console.error('❌ [WebSocket] 클라이언트가 없음');
      return false;
    }

    if (!isConnected) {
      console.error('❌ [WebSocket] 연결되지 않음');
      return false;
    }

    const message: Omit<ChatMessage, 'id' | 'createdAt'> = {
      chatRoomId,
      userId,
      userName,
      content,
      messageType,
    };

    const destination = `/app/chat.send.${chatRoomId}`;
    console.log('📤 [WebSocket] 메시지 전송 시도:', {
      destination,
      message,
    });
    console.log('📤 [WebSocket] 전송 destination:', destination);
    console.log(
      '📤 [WebSocket] 전송 메시지 상세:',
      JSON.stringify(message, null, 2)
    );

    try {
      clientRef.current.publish({
        destination,
        body: JSON.stringify(message),
      });
      console.log('✅ [WebSocket] 메시지 전송 성공');
      return true;
    } catch (error) {
      console.error('❌ [WebSocket] 메시지 전송 실패:', error);
      return false;
    }
  };

  // 마지막 읽음 위치 업데이트
  const updateLastRead = (lastReadMessageId: string | number) => {
    if (!clientRef.current || !isConnected) {
      console.error('❌ [WebSocket] 연결되지 않음');
      return;
    }

    try {
      clientRef.current.publish({
        destination: '/app/chat/last-read',
        body: JSON.stringify({
          chatRoomId,
          lastReadMessageId,
        }),
      });
      console.log(
        '📍 [WebSocket] 마지막 읽음 위치 업데이트:',
        lastReadMessageId
      );
    } catch (error) {
      console.error('❌ [WebSocket] 마지막 읽음 위치 업데이트 실패:', error);
    }
  };

  // 채팅방 나갈 때 마지막 읽음 처리
  const sendLastRead = (lastReadMessageId: number | string) => {
    // 문자열로 정규화
    const messageIdStr =
      typeof lastReadMessageId === 'string'
        ? lastReadMessageId
        : lastReadMessageId.toString();

    // 문자열이 숫자 형태인지 검증
    if (!/^\d+$/.test(messageIdStr)) {
      console.warn(
        '⚠️ [WebSocket] 유효하지 않은 메시지 ID 형태:',
        messageIdStr
      );
      return false;
    }

    // 마지막 메시지 ID를 ref에 문자열로 저장 (정밀도 보장)
    lastMessageIdRef.current = messageIdStr;

    if (!clientRef.current || !isConnected) {
      console.warn(
        '⚠️ [WebSocket] 연결되지 않음 - 마지막 읽음 처리는 연결 해제 시 처리됩니다'
      );
      return false;
    }

    try {
      const payload = {
        chatRoomId,
        lastReadMessageId: messageIdStr, // 문자열 그대로 전송
      };

      console.log('📍 [WebSocket] 마지막 읽음 처리 전송:', payload);
      console.log('🔍 [WebSocket] 원본 ID vs 전송 ID:', {
        original: lastReadMessageId,
        originalType: typeof lastReadMessageId,
        normalized: messageIdStr,
        normalizedType: typeof messageIdStr,
      });

      clientRef.current.publish({
        destination: '/app/chat/last-read',
        body: JSON.stringify(payload),
      });

      console.log('✅ [WebSocket] 마지막 읽음 처리 전송 완료');
      return true;
    } catch (error) {
      console.error('❌ [WebSocket] 마지막 읽음 처리 실패:', error);
      return false;
    }
  };

  return {
    isConnected,
    connectionError,
    sendMessage,
    updateLastRead,
    sendLastRead,
  };
};
