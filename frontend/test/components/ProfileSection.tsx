import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { MapPin, Clock, Star } from 'lucide-react-native';
import AppText from './AppText';
import { User } from '@/stores/userStore';
import { getUserReliability, ReliabilityResponse } from '@/api/user';

const Text = AppText;

// 온도에 따른 색상 결정 함수
const getTemperatureColor = (temperature: number): string => {
  if (temperature < 36.7) {
    return '#EF4444'; // 빨간색 - 낮은 신뢰도
  } else if (temperature < 36.9) {
    return '#F59E0B'; // 주황색 - 보통 신뢰도
  } else {
    return '#10B981'; // 초록색 - 높은 신뢰도
  }
};

interface ProfileSectionProps {
  user: User;
  variant?: 'default' | 'compact';
}

export default function ProfileSection({
  user,
  variant = 'default',
}: ProfileSectionProps) {
  const isCompact = variant === 'compact';
  const [currentReliability, setCurrentReliability] = useState<number>(
    user.reliabilityTemp || 36.5
  );
  const [isLoadingReliability, setIsLoadingReliability] = useState(false);

  // 실시간 신뢰도 조회
  useEffect(() => {
    const fetchReliability = async () => {
      if (!user.id) return;

      setIsLoadingReliability(true);
      try {
        console.log('🌡️ [PROFILE] 신뢰도 조회 시작 - userId:', user.id);
        const reliabilityData = await getUserReliability(user.id);

        console.log('✅ [PROFILE] 신뢰도 조회 성공:', reliabilityData);
        setCurrentReliability(reliabilityData.reliabilityTemp);
      } catch (error) {
        console.error('❌ [PROFILE] 신뢰도 조회 실패:', error);
        // 실패 시 기존 값 유지
        setCurrentReliability(user.reliabilityTemp || 36.5);
      } finally {
        setIsLoadingReliability(false);
      }
    };

    fetchReliability();
  }, [user.id, user.reliabilityTemp]);

  if (isCompact) {
    // compact 버전은 기존 스타일 유지
    return (
      <View style={[styles.profileSection, styles.profileSectionCompact]}>
        <View style={[styles.profileHeader, styles.profileHeaderCompact]}>
          <Image
            source={{
              uri:
                user.profileImage ||
                'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=200',
            }}
            style={styles.avatarCompact}
          />
          <View style={styles.profileInfo}>
            <Text variant="title" weight="bold" style={styles.userNameCompact}>
              {user.name || '사용자'}
            </Text>
          </View>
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
        </View>
      </View>
    );
  }

  // default 버전은 상세페이지 스타일 적용
  return (
    <View style={styles.ownerSection}>
      <Text style={styles.sectionTitle}>내 정보</Text>
      <View style={styles.ownerInfo}>
        <Image
          source={{
            uri:
              user.profileImage ||
              'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=200',
          }}
          style={styles.ownerProfileImage}
        />
        <View style={styles.ownerDetails}>
          <Text style={styles.ownerName}>{user.name || '사용자'}</Text>
          <Text style={styles.ownerJoinDate}>
            {user.joinDate ||
              new Date()
                .toLocaleDateString('ko-KR', {
                  year: 'numeric',
                  month: '2-digit',
                })
                .replace(/\//g, '.')}{' '}
            가입
          </Text>
          <View style={styles.temperatureContainer}>
            <Text style={styles.temperatureLabel}>신뢰도</Text>
            <View style={styles.temperatureBar}>
              <View
                style={[
                  styles.temperatureFill,
                  {
                    width: `${Math.min(100, Math.max(0, currentReliability))}%`,
                    backgroundColor: getTemperatureColor(currentReliability),
                  },
                ]}
              />
            </View>
            <Text style={styles.temperatureValue}>
              {isLoadingReliability
                ? '로딩 중...'
                : `${currentReliability.toFixed(1)}°C`}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // 상세페이지 스타일 (default 버전용)
  ownerSection: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 0,
  },
  ownerInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 12,
  },
  ownerProfileImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 12,
  },
  ownerDetails: {
    flex: 1,
  },
  ownerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  ownerJoinDate: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  temperatureContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  temperatureLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginRight: 8,
  },
  temperatureBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginRight: 8,
    overflow: 'hidden',
  },
  temperatureFill: {
    height: '100%',
    borderRadius: 4,
  },
  temperatureValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },

  // 기존 스타일 (compact 버전용)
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
