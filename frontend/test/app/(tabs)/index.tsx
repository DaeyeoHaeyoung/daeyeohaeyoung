import React from 'react';
import { useRouter } from 'expo-router';
import ServerDrivenPage from '@/components/serverDriven/ServerDrivenPage';
import { RentalPostCardData } from '@/components/RentalPostCard';

export default function HomeScreen() {
  const router = useRouter();

  const actionHandlers = {
    onItemPress: (item: RentalPostCardData) => {
      router.push(`/post/${item.id}`);
    },
    onRefresh: () => {
      // RentalItemsGrid에서 자체적으로 처리
    },
    onLoadMore: (lastItemId: number) => {
      // RentalItemsGrid에서 자체적으로 처리
    },
  };

  return <ServerDrivenPage pageId="home" actionHandlers={actionHandlers} />;
}
