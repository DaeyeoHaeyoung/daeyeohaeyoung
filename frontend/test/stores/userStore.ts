import React, { ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface User {
  // 백엔드 응답 필드들
  id: number;
  name: string;
  email: string;
  profileImage: string;
  role: string;

  // 프론트엔드에서만 사용하는 추가 필드들 (옵셔널)
  location?: string;
  joinDate?: string;
  rating?: number;
  reviewCount?: number;
  accountNumber?: string;
}

interface UserState {
  currentUser: User;
  setUser: (user: User) => void;
  updateUser: (user: Partial<User>) => void;
  clearUser: () => void;
}

const DEFAULT_CURRENT_USER: User = {
  // 백엔드 응답 필드들
  id: 1,
  name: '김철수',
  email: 'kim@example.com',
  profileImage:
    'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=200',
  role: 'USER',

  // 프론트엔드 추가 필드들
  location: '서울시 강남구',
  joinDate: '2023.03',
  rating: 4.8,
  reviewCount: 24,
  accountNumber: '1234-56-789012 (국민은행)',
};

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      currentUser: DEFAULT_CURRENT_USER,
      setUser: (user) => set({ currentUser: user }),
      updateUser: (userData) =>
        set((state) => ({
          currentUser: { ...state.currentUser, ...userData },
        })),
      clearUser: () => set({ currentUser: DEFAULT_CURRENT_USER }),
    }),
    {
      name: 'user-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

export function UserProvider({ children }: { children: ReactNode }) {
  return <React.Fragment>{children}</React.Fragment>;
}

export function useUser() {
  const currentUser = useUserStore((state) => state.currentUser);
  const updateUser = useUserStore((state) => state.updateUser);
  const setUser = useUserStore((state) => state.setUser);
  const clearUser = useUserStore((state) => state.clearUser);

  return { currentUser, updateUser, setUser, clearUser };
}
