import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { MapPin, Clock, Star } from 'lucide-react-native';
import AppText from './AppText';

const Text = AppText;

interface User {
  name: string;
  avatar: string;
  location: string;
  joinDate: string;
  rating: string;
  reviewCount: number;
}

interface ProfileSectionProps {
  user: User;
}

export default function ProfileSection({ user }: ProfileSectionProps) {
  return (
    <View style={styles.profileSection}>
      <View style={styles.profileHeader}>
        <Image source={{ uri: user.avatar }} style={styles.avatar} />
        <View style={styles.profileInfo}>
          <Text variant="title" weight="bold" style={styles.userName}>
            {user.name}
          </Text>
          <View style={styles.locationContainer}>
            <MapPin size={14} color="#6B7280" />
            <Text variant="body" color="secondary" style={styles.location}>
              {user.location}
            </Text>
          </View>
          <View style={styles.joinDateContainer}>
            <Clock size={14} color="#6B7280" />
            <Text variant="caption" color="secondary" style={styles.joinDate}>
              {user.joinDate} 가입
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.ratingSection}>
        <View style={styles.ratingContainer}>
          <Star size={16} color="#FFD700" fill="#FFD700" />
          <Text variant="body" weight="semibold" style={styles.rating}>
            {user.rating}
          </Text>
          <Text variant="caption" color="secondary" style={styles.reviewCount}>
            ({user.reviewCount}개 후기)
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  profileSection: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 8,
    borderBottomColor: '#F3F4F6',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 16,
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    marginBottom: 8,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  location: {
    marginLeft: 4,
  },
  joinDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  joinDate: {
    marginLeft: 4,
  },
  ratingSection: {
    alignItems: 'center',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rating: {
    marginLeft: 4,
  },
  reviewCount: {
    marginLeft: 4,
  },
});
