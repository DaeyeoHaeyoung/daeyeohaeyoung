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
}

// 샘플 채팅방 데이터
const INITIAL_CHAT_ROOMS: ChatRoom[] = [
  {
    id: 'sample_chat_1',
    otherUser: {
      id: 'user_minsu',
      name: '민수님',
      avatar:
        'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=100',
    },
    lastMessage: '내일 오후 3시에 만날까요?',
    timestamp: '오후 2:30',
    unreadCount: 2,
    itemTitle: '캠핑 텐트 대여',
    itemImage:
      'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=100',
    postId: 'post_1',
  },
  {
    id: 'sample_chat_2',
    otherUser: {
      id: 'user_younghee',
      name: '영희님',
      avatar:
        'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg?auto=compress&cs=tinysrgb&w=100',
    },
    lastMessage: '전동드릴 사용법 알려주세요',
    timestamp: '오전 11:20',
    unreadCount: 0,
    itemTitle: '전동드릴 대여',
    itemImage:
      'https://images.pexels.com/photos/162553/keys-workshop-mechanic-tools-162553.jpeg?auto=compress&cs=tinysrgb&w=100',
    postId: 'post_2',
  },
];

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

  return {
    chatRooms,
    addChatRoom,
    updateLastMessage,
    markAsRead,
  };
}

export function ChatProvider({ children }: { children: ReactNode }) {
  return React.createElement(React.Fragment, null, children);
}
