/**
 * 아이템(게시글) 관련 API 함수들
 */

import { getRequest, postRequest, patchRequest, deleteRequest } from './requests';

// Location 타입 정의
export interface Location {
  lat: number;
  lng: number;
}

// 아이템 생성 요청 타입 (백엔드 ItemCreateRequest와 매칭)
export interface ItemCreateRequest {
  title: string;
  name: string;
  description: string;
  dailyRentAmount: number;
  damageCompAmount: number;
  lateFeeAmt: number;
  imageKey: string | null;
  location: Location;
}

// 아이템 응답 타입 (백엔드 ItemResponse와 매칭)
export interface ItemResponse {
  id: number;
  ownerId: number;
  title: string;
  name: string;
  description: string;
  dailyRentAmount: number;
  damageCompAmount: number;
  lateFeeAmt: number;
  imageKey: string | null;
  imageUrl: string | null;
  status: 'AVAILABLE' | 'RENTED' | 'RETURNED' | 'DELETED';
  location: Location;
  createdAt: string;
  updatedAt: string;
}

// 아이템 수정 요청 타입
export interface ItemUpdateRequest {
  title?: string;
  name?: string;
  description?: string;
  dailyRentAmount?: number;
  damageCompAmount?: number;
  lateFeeAmt?: number;
  imageKey?: string | null;
  location?: Location;
}

/**
 * 아이템 생성
 */
export const createItem = async (itemData: ItemCreateRequest): Promise<ItemResponse> => {
  return postRequest<ItemResponse, ItemCreateRequest>('/items', itemData);
};

/**
 * 특정 아이템 조회
 */
export const getItem = async (itemId: number): Promise<ItemResponse> => {
  return getRequest<ItemResponse>(`/items/${itemId}`);
};

/**
 * 아이템 수정
 */
export const updateItem = async (itemId: number, itemData: ItemUpdateRequest): Promise<ItemResponse> => {
  return patchRequest<ItemResponse, ItemUpdateRequest>(`/items/${itemId}`, itemData);
};

/**
 * 아이템 삭제
 */
export const deleteItem = async (itemId: number): Promise<void> => {
  return deleteRequest<void>(`/items/${itemId}`);
};
