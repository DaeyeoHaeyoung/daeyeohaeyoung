import { getRequest } from './requests';

// API 응답 타입 정의
export interface ApiResponse<T> {
  code: string;
  message: string;
  data: T;
}

// DTO 타입 정의
export interface ItemBriefDto {
  itemId: number;
  title: string;
  name: string;
  imageKey: string | null;
  dailyRentAmount: number;
  damageCompAmount: number;
  lateFeeAmt: number;
}

export interface SellerActiveItemDto {
  itemId: number;
  title: string;
  name: string;
  imageKey: string | null;
  dailyRentAmount: number;
  damageCompAmount: number;
  lateFeeAmt: number;
  startAt: string;
  dueAt: string;
  renterName: string;
}

export interface ItemWithRentalDatesDto {
  itemId: number;
  title: string;
  name: string;
  imageKey: string | null;
  dailyRentAmount: number;
  damageCompAmount: number;
  lateFeeAmt: number;
  startAt: string;
  dueAt: string;
}

export interface SellerInventoryResponse {
  available: ItemBriefDto[];
  active: SellerActiveItemDto[];
}

export interface RenterRentalResponse {
  ongoing: ItemWithRentalDatesDto[];
  ended: ItemWithRentalDatesDto[];
}

/**
 * [판매자] 판매 이력 목록 조회
 * @param section - 'available' | 'active' | undefined (전체)
 */
export const getSellerInventory = async (
  section?: 'available' | 'active'
): Promise<
  SellerInventoryResponse | ItemBriefDto[] | SellerActiveItemDto[]
> => {
  const params = new URLSearchParams();
  if (section) {
    params.append('section', section);
  }

  const queryString = params.toString();
  const url = queryString
    ? `/rentals/seller/inventory?${queryString}`
    : '/rentals/seller/inventory';

  const response = await getRequest<
    ApiResponse<
      SellerInventoryResponse | ItemBriefDto[] | SellerActiveItemDto[]
    >
  >(url);
  return response.data;
};

/**
 * [대여자] 대여 이력 목록 조회
 * @param section - 'ongoing' | 'ended' | undefined (전체)
 */
export const getRenterRentals = async (
  section?: 'ongoing' | 'ended'
): Promise<RenterRentalResponse | ItemWithRentalDatesDto[]> => {
  const params = new URLSearchParams();
  if (section) {
    params.append('section', section);
  }

  const queryString = params.toString();
  const url = queryString
    ? `/rentals/renter/rentals?${queryString}`
    : '/rentals/renter/rentals';

  const response = await getRequest<
    ApiResponse<RenterRentalResponse | ItemWithRentalDatesDto[]>
  >(url);
  return response.data;
};
