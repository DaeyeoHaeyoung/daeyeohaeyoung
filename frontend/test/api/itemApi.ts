/**
 * 아이템(게시글) 관련 API 함수들
 */

import {
  getRequest,
  postRequest,
  patchRequest,
  deleteRequest,
} from './requests';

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
  maxRentalDays: number;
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
  status: 'AVAILABLE' | 'RENTED' | 'HIDDEN' | 'DELETED';
  maxRentalDays: number;
  location: Location;
  createdAt: string;
  updatedAt: string;
  ownerName: string | null;
  ownerReliabilityTemp: number | null;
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
  maxRentalDays?: number;
  location?: Location;
}

interface ApiResponse<T> {
  code: string;
  message: string;
  data: T;
}

/**
 * 아이템 생성
 */
export const createItem = async (
  itemData: ItemCreateRequest
): Promise<ItemResponse> => {
  const response = await postRequest<
    ApiResponse<ItemResponse>,
    ItemCreateRequest
  >('/items', itemData);
  return response.data;
};

/**
 * 특정 아이템 조회
 */
export const getItem = async (itemId: number): Promise<ItemResponse> => {
  const response = await getRequest<ApiResponse<ItemResponse>>(
    `/items/${itemId}`
  );
  return response.data;
};

/**
 * 아이템 수정
 */
export const updateItem = async (
  itemId: number,
  itemData: ItemUpdateRequest
): Promise<ItemResponse> => {
  const response = await patchRequest<
    ApiResponse<ItemResponse>,
    ItemUpdateRequest
  >(`/items/${itemId}`, itemData);
  return response.data;
};

/**
 * 전체 아이템 목록 조회 (커서 기반 페이징)
 */
export const getItems = async (
  cursorId?: number,
  size: number = 10
): Promise<ItemResponse[]> => {
  const params = new URLSearchParams();
  if (cursorId) {
    params.append('cursorId', cursorId.toString());
  }
  params.append('size', size.toString());

  const queryString = params.toString();
  const url = queryString ? `/items?${queryString}` : '/items';

  const response = await getRequest<ApiResponse<ItemResponse[]>>(url);
  return response.data;
};

/**
 * 아이템 삭제
 */
export const deleteItem = async (itemId: number): Promise<void> => {
  await deleteRequest<ApiResponse<void>>(`/items/${itemId}`);
};
