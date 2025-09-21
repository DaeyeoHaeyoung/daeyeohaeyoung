import React from 'react';
import {
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Eye } from 'lucide-react-native';
import AppText from '@/components/AppText';

const Text = AppText;

export interface RentalPostCardData {
  id: string;
  title: string;
  price: string;
  period: string;
  location: string;
  distance: string;
  image: string;
  views: number;
  timeAgo: string;
  userId?: string;
}

interface RentalPostCardProps {
  post: RentalPostCardData;
  onPress?: () => void;
  style?: ViewStyle;
}

export default function RentalPostCard({ post, onPress, style }: RentalPostCardProps) {
  return (
    <TouchableOpacity
      style={[styles.card, style]}
      onPress={onPress}
      activeOpacity={onPress ? 0.8 : 1}
      disabled={!onPress}
    >
      <Image source={{ uri: post.image }} style={styles.image} />
      <View style={styles.content}>
        <Text variant="body" weight="semibold" style={styles.title} numberOfLines={2}>
          {post.title}
        </Text>

        <View style={styles.infoRow}>
          <Text variant="body" weight="semibold" color="brand" style={styles.price}>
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
            <Text variant="caption" color="tertiary" style={styles.distance}>
              {post.distance}
            </Text>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.viewCount}>
              <Eye size={12} color="#6B7280" />
              <Text variant="caption" color="secondary" style={styles.viewText}>
                {post.views}
              </Text>
            </View>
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
  title: {
    lineHeight: 22,
    marginBottom: 4,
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
  viewCount: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewText: {
    marginLeft: 2,
  },
  timeAgo: {
    marginLeft: 2,
  },
});
