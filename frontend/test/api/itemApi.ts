import { getRequest, postRequest, patchRequest, deleteRequest } from './requests';

export interface Location {
  lat: number;
  lng: number;
}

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

interface ApiResponse<T> {
  code: string;
  message: string;
  data: T;
}

export const createItem = async (itemData: ItemCreateRequest): Promise<ItemResponse> => {
  const response = await postRequest<ApiResponse<ItemResponse>, ItemCreateRequest>('/items', itemData);
  return response.data;
};

export const getItem = async (itemId: number): Promise<ItemResponse> => {
  const response = await getRequest<ApiResponse<ItemResponse>>(`/items/${itemId}`);
  return response.data;
};

export const updateItem = async (itemId: number, itemData: ItemUpdateRequest): Promise<ItemResponse> => {
  const response = await patchRequest<ApiResponse<ItemResponse>, ItemUpdateRequest>(`/items/${itemId}`, itemData);
  return response.data;
};

export const deleteItem = async (itemId: number): Promise<void> => {
  await deleteRequest<ApiResponse<void>>(`/items/${itemId}`);
};
