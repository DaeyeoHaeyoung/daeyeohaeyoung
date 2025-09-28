import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Calendar,
  MapPin,
  Clock,
  MessageCircle,
  MoreVertical,
} from 'lucide-react-native';
import Colors from '@/constants/Theme';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
import {
  getRenterRentals,
  ItemWithRentalDatesDto,
  RenterRentalResponse,
} from '@/api/rentalApi';
import { useImageUrl } from '@/hooks/useImageUrl';

const Text = AppText;

// 이미지 URL을 가져오는 컴포넌트
function RentalImage({
  imageKey,
  style,
}: {
  imageKey: string | null;
  style: any;
}) {
  const { imageUrl, loading } = useImageUrl(imageKey);

  return (
    <Image
      source={{
        uri: imageUrl || 'https://via.placeholder.com/80x80?text=No+Image',
      }}
      style={style}
    />
  );
}

export default function MyRentalsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'ongoing' | 'completed'>(
    'ongoing'
  );
  const [rentalData, setRentalData] = useState<RenterRentalResponse | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showMenu, setShowMenu] = useState<number | null>(null);

  useEffect(() => {
    loadRentalData();
  }, []);

  const loadRentalData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getRenterRentals();
      setRentalData(data as RenterRentalResponse);
    } catch (err) {
      console.error('대여 데이터 로딩 실패:', err);
      setError('대여 데이터를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  const getDaysLeft = (dueAt: string) => {
    const dueDate = new Date(dueAt);
    const today = new Date();
    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getStatus = (dueAt: string) => {
    const daysLeft = getDaysLeft(dueAt);
    if (daysLeft > 0) {
      return '대여중';
    } else if (daysLeft === 0) {
      return '반납예정';
    } else {
      return '연체중';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case '대여중':
        return Colors.primary;
      case '반납완료':
        return '#10B981';
      case '연체중':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case '대여중':
        return Colors.primaryLight;
      case '반납완료':
        return '#F0FDF4';
      case '연체중':
        return '#FEF2F2';
      default:
        return '#F3F4F6';
    }
  };

  const filteredRentals = rentalData
    ? activeTab === 'ongoing'
      ? [...rentalData.ongoing].sort((a, b) => b.itemId - a.itemId) // 최신순 정렬
      : [...rentalData.ended].sort((a, b) => b.itemId - a.itemId) // 최신순 정렬
    : [];

  const handleChat = (rental: ItemWithRentalDatesDto) => {
    router.push({
      pathname: `/chat-room/rental_${rental.itemId}` as any,
      params: {
        id: `rental_${rental.itemId}`,
        itemTitle: rental.title,
        itemImage: rental.imageKey || '',
      },
    });
  };

  const handleMenuToggle = (itemId: number) => {
    setShowMenu(showMenu === itemId ? null : itemId);
  };

  const handleCardPress = (itemId: number) => {
    setShowMenu(null);
    router.push(`/post/${itemId}`);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header title="내가 대여 중" showBack />

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'ongoing' && styles.activeTab]}
          onPress={() => setActiveTab('ongoing')}
        >
          <Text
            variant="label"
            weight="medium"
            style={[
              styles.tabText,
              activeTab === 'ongoing' && styles.activeTabText,
            ]}
          >
            진행중
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'completed' && styles.activeTab]}
          onPress={() => setActiveTab('completed')}
        >
          <Text
            variant="label"
            weight="medium"
            style={[
              styles.tabText,
              activeTab === 'completed' && styles.activeTabText,
            ]}
          >
            완료
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {loading ? (
          <View style={styles.emptyContainer}>
            <Text variant="body" weight="medium" style={styles.emptyTitle}>
              데이터를 불러오는 중...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.emptyContainer}>
            <Text variant="body" weight="medium" style={styles.emptyTitle}>
              {error}
            </Text>
          </View>
        ) : filteredRentals.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text variant="body" weight="medium" style={styles.emptyTitle}>
              {activeTab === 'ongoing'
                ? '진행 중인 대여가 없습니다'
                : '완료된 대여가 없습니다'}
            </Text>
            <Text
              variant="label"
              color="secondary"
              align="center"
              style={styles.emptySubtitle}
            >
              {activeTab === 'ongoing'
                ? '새로운 물건을 대여해보세요'
                : '대여 내역이 여기에 표시됩니다'}
            </Text>
          </View>
        ) : (
          filteredRentals.map((rental, index) => {
            const status =
              activeTab === 'ongoing' ? getStatus(rental.dueAt) : '완료';
            const daysLeft = getDaysLeft(rental.dueAt);

            return (
              <TouchableOpacity
                key={`${rental.itemId}-${rental.startAt}-${rental.dueAt}-${index}`}
                style={styles.listItem}
                onPress={() => handleCardPress(rental.itemId)}
                activeOpacity={0.7}
              >
                <View style={styles.itemContent}>
                  <RentalImage
                    imageKey={rental.imageKey}
                    style={styles.itemImage}
                  />
                  <View style={styles.itemInfo}>
                    <View style={styles.titleRow}>
                      <Text
                        variant="body"
                        weight="semibold"
                        style={styles.itemTitle}
                      >
                        {rental.title}
                      </Text>
                      {/* 메뉴 버튼을 맨 우측에 배치 */}
                      <View style={styles.menuContainer}>
                        <TouchableOpacity
                          style={styles.menuButton}
                          onPress={(e) => {
                            e.stopPropagation();
                            handleMenuToggle(rental.itemId);
                          }}
                        >
                          <MoreVertical size={20} color="#6B7280" />
                        </TouchableOpacity>
                        {showMenu === rental.itemId && (
                          <View style={styles.menuDropdown}>
                            <TouchableOpacity
                              style={styles.menuItem}
                              onPress={(e) => {
                                e.stopPropagation();
                                setShowMenu(null);
                                handleChat(rental);
                              }}
                            >
                              <Text style={styles.menuText}>채팅하기</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    </View>

                    <View style={styles.infoRow}>
                      <Calendar size={14} color="#6B7280" />
                      <Text
                        variant="caption"
                        color="secondary"
                        style={styles.infoText}
                      >
                        {formatDate(rental.startAt)} ~{' '}
                        {formatDate(rental.dueAt)}
                      </Text>
                    </View>

                    {activeTab === 'ongoing' && status === '대여중' && (
                      <View style={styles.infoRow}>
                        <Clock size={14} color={Colors.primary} />
                        <Text
                          variant="caption"
                          weight="medium"
                          style={[styles.infoText, { color: Colors.primary }]}
                        >
                          {daysLeft}일 남음
                        </Text>
                      </View>
                    )}

                    {activeTab === 'ongoing' && status === '연체중' && (
                      <View style={styles.infoRow}>
                        <Clock size={14} color="#EF4444" />
                        <Text
                          variant="caption"
                          weight="medium"
                          style={[styles.infoText, { color: '#EF4444' }]}
                        >
                          {Math.abs(daysLeft)}일 연체
                        </Text>
                      </View>
                    )}

                    <View style={styles.priceInfo}>
                      <Text
                        variant="caption"
                        color="secondary"
                        style={styles.dailyPrice}
                      >
                        {formatPrice(rental.dailyRentAmount)}원/일
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    margin: 16,
    borderRadius: 8,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeTab: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    color: '#6B7280',
  },
  activeTabText: {
    color: '#111827',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    color: '#374151',
    marginBottom: 8,
  },
  emptySubtitle: {},
  listItem: {
    flexDirection: 'row',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  ownerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ownerAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 8,
  },
  ownerName: {},
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {},
  itemContent: {
    flexDirection: 'row',
    flex: 1,
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  itemTitle: {
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  infoText: {
    marginLeft: 4,
  },
  priceInfo: {
    marginTop: 8,
  },
  dailyPrice: {},
  totalPrice: {
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  menuContainer: {
    position: 'relative',
    zIndex: 10,
  },
  menuButton: {
    padding: 8,
  },
  menuDropdown: {
    position: 'absolute',
    top: 40,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 1000,
    minWidth: 100,
  },
  menuItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  lastMenuItem: {
    borderBottomWidth: 0,
  },
  menuText: {
    fontSize: 14,
    color: '#374151',
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  chatButtonText: {
    color: Colors.primaryDark,
    marginLeft: 4,
  },
});
