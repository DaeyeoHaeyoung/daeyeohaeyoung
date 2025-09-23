import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { MapPin, Clock, Star } from 'lucide-react-native';
import AppText from './AppText';
import { User } from '@/stores/userStore';

const Text = AppText;

interface ProfileSectionProps {
  user: User;
  variant?: 'default' | 'compact';
}

export default function ProfileSection({
  user,
  variant = 'default',
}: ProfileSectionProps) {
  const isCompact = variant === 'compact';
  return (
    <View
      style={[styles.profileSection, isCompact && styles.profileSectionCompact]}
    >
      <View
        style={[styles.profileHeader, isCompact && styles.profileHeaderCompact]}
      >
        <Image
          source={{
            uri:
              user.profileImage ||
              'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=200',
          }}
          style={[styles.avatar, isCompact && styles.avatarCompact]}
        />
        <View style={styles.profileInfo}>
          <Text
            variant="title"
            weight="bold"
            style={[styles.userName, isCompact && styles.userNameCompact]}
          >
            {user.name || '사용자'}
          </Text>
          {!isCompact && (
            <>
              <View style={styles.locationContainer}>
                <MapPin size={14} color="#6B7280" />
                <Text variant="body" color="secondary" style={styles.location}>
                  {user.location || '위치 미설정'}
                </Text>
              </View>
              <View style={styles.joinDateContainer}>
                <Clock size={14} color="#6B7280" />
                <Text
                  variant="caption"
                  color="secondary"
                  style={styles.joinDate}
                >
                  {user.joinDate || '가입일 미설정'} 가입
                </Text>
              </View>
            </>
          )}
        </View>
        {isCompact && (
          <View style={styles.ratingSectionCompact}>
            <View style={styles.ratingContainer}>
              <Star size={16} color="#FFD700" fill="#FFD700" />
              <Text variant="body" weight="semibold" style={styles.rating}>
                {user.rating || '0.0'}
              </Text>
              <Text
                variant="caption"
                color="secondary"
                style={styles.reviewCount}
              >
                ({user.reviewCount || 0}개 후기)
              </Text>
            </View>
          </View>
        )}
      </View>

      {!isCompact && (
        <View style={styles.ratingSection}>
          <View style={styles.ratingContainer}>
            <Star size={16} color="#FFD700" fill="#FFD700" />
            <Text variant="body" weight="semibold" style={styles.rating}>
              {user.rating || '0.0'}
            </Text>
            <Text
              variant="caption"
              color="secondary"
              style={styles.reviewCount}
            >
              ({user.reviewCount || 0}개 후기)
            </Text>
          </View>
        </View>
      )}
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
  // Compact variant styles
  profileSectionCompact: {
    padding: 0,
    backgroundColor: 'transparent',
    borderBottomWidth: 0,
  },
  profileHeaderCompact: {
    marginBottom: 0,
    justifyContent: 'space-between',
  },
  avatarCompact: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  userNameCompact: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  ratingSectionCompact: {
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
});
