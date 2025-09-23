import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { ReactNode } from 'react';

export interface ChatRoom {
  id: string;
  otherUser: {
    id: string;
    name: string;
    avatar: string;
  };
  lastMessage: string;
  timestamp: string;
  unreadCount: number;
  itemTitle: string;
  itemImage: string;
  postId: string;
}

interface ChatState {
  chatRooms: ChatRoom[];
  addChatRoom: (chatRoom: ChatRoom) => void;
  updateLastMessage: (
    chatRoomId: string,
    message: string,
    timestamp: string
  ) => void;
  markAsRead: (chatRoomId: string) => void;
  getChatRoomsForUser: (userId: number) => ChatRoom[];
}

// 사용자별 채팅방 데이터
const CHAT_ROOMS_BY_USER: { [userId: number]: ChatRoom[] } = {
  // 김철수 (user1) - 영희와의 채팅방만 표시 (철수 관점)
  1: [
    {
      id: 'chat_chulsoo_younghee',
      otherUser: {
        id: 'user2',
        name: '이영희',
        avatar:
          'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&w=100',
      },
      lastMessage: '캠핑 텐트 언제 빌려주실 수 있나요?', // 영희가 보낸 메시지
      timestamp: '오후 2:30',
      unreadCount: 2,
      itemTitle: '캠핑 텐트 대여',
      itemImage:
        'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=100',
      postId: 'post_1',
    },
  ],
  // 이영희 (user2) - 철수와의 채팅방만 표시 (영희 관점)
  2: [
    {
      id: 'chat_younghee_chulsoo',
      otherUser: {
        id: 'user1',
        name: '김철수',
        avatar:
          'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=100',
      },
      lastMessage: '네, 언제든지 가능합니다!', // 철수가 보낸 메시지
      timestamp: '오전 11:20',
      unreadCount: 0,
      itemTitle: '캠핑 텐트 대여',
      itemImage:
        'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=100',
      postId: 'post_1',
    },
  ],
};

// 기본 채팅방 데이터 (사용자 ID가 없을 때)
const INITIAL_CHAT_ROOMS: ChatRoom[] = [];

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      chatRooms: INITIAL_CHAT_ROOMS,

      addChatRoom: (newChatRoom) =>
        set((state) => {
          // 이미 존재하는 채팅방인지 확인
          const existingIndex = state.chatRooms.findIndex(
            (room) => room.id === newChatRoom.id
          );
          if (existingIndex >= 0) {
            // 기존 채팅방이 있으면 맨 위로 이동
            const updatedRooms = [...state.chatRooms];
            const existingRoom = updatedRooms.splice(existingIndex, 1)[0];
            return { chatRooms: [existingRoom, ...updatedRooms] };
          } else {
            // 새로운 채팅방 추가
            return { chatRooms: [newChatRoom, ...state.chatRooms] };
          }
        }),

      updateLastMessage: (chatRoomId, message, timestamp) =>
        set((state) => ({
          chatRooms: state.chatRooms.map((room) => {
            if (room.id === chatRoomId) {
              return {
                ...room,
                lastMessage: message,
                timestamp,
                unreadCount: room.unreadCount + 1,
              };
            }
            return room;
          }),
        })),

      markAsRead: (chatRoomId) =>
        set((state) => ({
          chatRooms: state.chatRooms.map((room) => {
            if (room.id === chatRoomId) {
              return { ...room, unreadCount: 0 };
            }
            return room;
          }),
        })),

      getChatRoomsForUser: (userId: number) => {
        console.log('💬 [CHAT] 사용자별 채팅방 조회:', userId);
        const userChatRooms = CHAT_ROOMS_BY_USER[userId] || [];
        console.log('💬 [CHAT] 반환할 채팅방 수:', userChatRooms.length);
        return userChatRooms;
      },
    }),
    {
      name: 'chat-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export function useChat() {
  const chatRooms = useChatStore((state) => state.chatRooms);
  const addChatRoom = useChatStore((state) => state.addChatRoom);
  const updateLastMessage = useChatStore((state) => state.updateLastMessage);
  const markAsRead = useChatStore((state) => state.markAsRead);
  const getChatRoomsForUser = useChatStore(
    (state) => state.getChatRoomsForUser
  );

  return {
    chatRooms,
    addChatRoom,
    updateLastMessage,
    markAsRead,
    getChatRoomsForUser,
  };
}

export function ChatProvider({ children }: { children: ReactNode }) {
  return React.createElement(React.Fragment, null, children);
}
