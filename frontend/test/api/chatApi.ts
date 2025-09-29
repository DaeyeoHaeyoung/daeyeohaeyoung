import { getRequest, postRequest, deleteRequest } from './requests';

// 메시지 타입 enum
export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  EMOJI = 'EMOJI',
}

// 채팅 메시지 인터페이스
export interface ChatMessage {
  id: string;
  chatRoomId: number;
  userId: number;
  userName: string;
  content: string;
  messageType: MessageType;
  createdAt: string;
}

// 채팅방 응답 인터페이스
export interface ChatRoomResponse {
  chatRoomId: number;
  itemId: number;
  chatRoomName: string;
  lastMessage: string;
  otherUserId: number;
  otherUserName: string;
  itemImageUrl: string;
  opponentProfileImageUrl: string;
  lastMessageTime: string;
  unreadCount: number;
  rentalStatus?: 'none' | 'active' | 'returned';
  rentalId?: number;
}

// 채팅방 생성 요청 인터페이스
export interface ChatRoomRequest {
  name: string;
}

// 채팅 메시지 페이지네이션 응답 (백엔드 응답 구조에 맞춤)
export interface ChatMessageSliceResponse {
  messages: ChatMessage[];
  hasNext: boolean;
  nextCursorId: string | null;
}

interface ApiResponse<T> {
  code: string;
  message: string;
  data: T;
}

// 채팅방 생성
export const createChatRoom = async (
  itemId: number,
  targetUserId: number,
  chatRoomRequest: ChatRoomRequest
): Promise<void> => {
  await postRequest<ApiResponse<void>, ChatRoomRequest>(
    `/v1/items/${itemId}/chat?targetUserId=${targetUserId}`,
    chatRoomRequest
  );
};

// 특정 아이템의 채팅방 목록 조회
export const getChatRooms = async (
  itemId: number
): Promise<ChatRoomResponse[]> => {
  const response = await getRequest<ApiResponse<ChatRoomResponse[]>>(
    `/v1/items/${itemId}/chat/rooms`
  );
  return response.data;
};

// 사용자의 모든 채팅방 목록 조회
export const getAllUserChatRooms = async (): Promise<ChatRoomResponse[]> => {
  const response = await getRequest<ApiResponse<ChatRoomResponse[]>>(
    `/v1/items/chat/rooms`
  );
  return response.data;
};

// 채팅방 삭제
export const deleteChatRoom = async (chatRoomId: number): Promise<void> => {
  await deleteRequest<ApiResponse<void>>(`/v1/items/${chatRoomId}`);
};

// 채팅 메시지 목록 조회 (페이지네이션)
export const getChatMessages = async (
  chatRoomId: number,
  cursorId?: string,
  size: number = 20
): Promise<ChatMessageSliceResponse> => {
  const params = new URLSearchParams({ size: size.toString() });
  if (cursorId) {
    params.append('cursorId', cursorId);
  }

  const response = await getRequest<ApiResponse<ChatMessageSliceResponse>>(
    `/v1/chat/rooms/${chatRoomId}/messages?${params.toString()}`
  );
  return response.data;
};
