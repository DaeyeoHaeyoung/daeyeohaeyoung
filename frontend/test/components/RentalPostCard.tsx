import React from 'react';
import {
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import AppText from '@/components/AppText';

const Text = AppText;

// 아이템 상태 관련 유틸리티 함수들
const getStatusText = (status: string) => {
  switch (status) {
    case 'AVAILABLE':
      return '대여가능';
    case 'RENTED':
      return '대여중';
    case 'HIDDEN':
      return '숨김';
    case 'DELETED':
      return '삭제됨';
    default:
      return '';
  }
};

const getStatusBadgeStyle = (status: string) => {
  switch (status) {
    case 'AVAILABLE':
      return { backgroundColor: '#DCFCE7' }; // green-100
    case 'RENTED':
      return { backgroundColor: '#FEF3C7' }; // yellow-100
    case 'HIDDEN':
      return { backgroundColor: '#F3F4F6' }; // gray-100
    case 'DELETED':
      return { backgroundColor: '#FEE2E2' }; // red-100
    default:
      return { backgroundColor: '#F3F4F6' }; // gray-100
  }
};

const getStatusTextStyle = (status: string) => {
  switch (status) {
    case 'AVAILABLE':
      return { color: '#166534' }; // green-800
    case 'RENTED':
      return { color: '#92400E' }; // yellow-800
    case 'HIDDEN':
      return { color: '#374151' }; // gray-700
    case 'DELETED':
      return { color: '#991B1B' }; // red-800
    default:
      return { color: '#374151' }; // gray-700
  }
};

export interface RentalPostCardData {
  id: string;
  title: string;
  price: string;
  period: string;
  location: string;
  distance: string;
  image: string;
  timeAgo: string;
  userId?: string;
  status?: 'AVAILABLE' | 'RENTED' | 'HIDDEN' | 'DELETED';
  ownerName?: string | undefined;
  ownerReliabilityTemp?: number | undefined;
}

interface RentalPostCardProps {
  post: RentalPostCardData;
  onPress?: () => void;
  style?: ViewStyle;
}

export default function RentalPostCard({
  post,
  onPress,
  style,
}: RentalPostCardProps) {
  return (
    <TouchableOpacity
      style={[styles.card, style]}
      onPress={onPress}
      activeOpacity={onPress ? 0.8 : 1}
      disabled={!onPress}
    >
      <Image source={{ uri: post.image }} style={styles.image} />
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text
            variant="body"
            weight="semibold"
            style={styles.title}
            numberOfLines={2}
          >
            {post.title}
          </Text>
          {post.status &&
            post.status !== 'AVAILABLE' &&
            getStatusText(post.status) && (
              <View
                style={[styles.statusBadge, getStatusBadgeStyle(post.status)]}
              >
                <Text
                  style={[styles.statusText, getStatusTextStyle(post.status)]}
                >
                  {getStatusText(post.status)}
                </Text>
              </View>
            )}
        </View>

        <View style={styles.infoRow}>
          <Text
            variant="body"
            weight="semibold"
            color="brand"
            style={styles.price}
          >
            {post.price}
          </Text>
          <Text variant="label" color="secondary" style={styles.period}>
            {post.period}
          </Text>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.locationRow}>
            <Text variant="label" color="secondary">
              {post.location}
            </Text>
            {post.distance && (
              <Text variant="caption" color="tertiary" style={styles.distance}>
                {post.distance}
              </Text>
            )}
          </View>

          <View style={styles.statsRow}>
            <Text variant="caption" color="tertiary" style={styles.timeAgo}>
              {post.timeAgo}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  image: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  title: {
    flex: 1,
    lineHeight: 22,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    flexShrink: 0,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  price: {},
  period: {
    marginLeft: 4,
  },
  metaRow: {
    justifyContent: 'space-between',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  distance: {
    marginLeft: 2,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeAgo: {
    marginLeft: 2,
  },
});
