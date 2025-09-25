import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Eye,
  MessageCircle,
  CreditCard as Edit3,
  Trash2,
  Calendar,
  MoreVertical,
} from 'lucide-react-native';
import Colors from '@/constants/Theme';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
import {
  getSellerInventory,
  ItemBriefDto,
  SellerActiveItemDto,
  SellerInventoryResponse,
} from '@/api/rentalApi';
import { useImageUrl } from '@/hooks/useImageUrl';

const Text = AppText;

// 이미지 URL을 가져오는 컴포넌트
function ListingImage({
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

export default function MyListingsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'active' | 'rented' | 'paused'>(
    'active'
  );
  const [inventoryData, setInventoryData] =
    useState<SellerInventoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showMenu, setShowMenu] = useState<number | null>(null);

  useEffect(() => {
    loadInventoryData();
  }, []);

  const loadInventoryData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getSellerInventory();
      setInventoryData(data as SellerInventoryResponse);
    } catch (err) {
      console.error('판매 데이터 로딩 실패:', err);
      setError('판매 데이터를 불러오는데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case '대여가능':
        return '#10B981';
      case '대여중':
        return Colors.primary;
      case '일시정지':
        return '#6B7280';
      default:
        return '#6B7280';
    }
  };

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case '대여가능':
        return '#F0FDF4';
      case '대여중':
        return Colors.primaryLight;
      case '일시정지':
        return '#F3F4F6';
      default:
        return '#F3F4F6';
    }
  };

  const filteredListings = inventoryData
    ? activeTab === 'active'
      ? [...inventoryData.available].sort((a, b) => b.itemId - a.itemId) // 최신순 정렬
      : activeTab === 'rented'
      ? [...inventoryData.active].sort((a, b) => b.itemId - a.itemId) // 최신순 정렬
      : []
    : [];

  const handleEdit = (listingId: string) => {
    Alert.alert('수정', '게시글을 수정하시겠습니까?');
  };

  const handleDelete = (listingId: string) => {
    Alert.alert('삭제 확인', '정말로 이 게시글을 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: () => {
          Alert.alert('완료', '게시글이 삭제되었습니다.');
        },
      },
    ]);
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
      <Header title="내가 판매 중" showBack />

      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'active' && styles.activeTab]}
          onPress={() => setActiveTab('active')}
        >
          <Text
            variant="label"
            weight="medium"
            style={[
              styles.tabText,
              activeTab === 'active' && styles.activeTabText,
            ]}
          >
            대여가능
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'rented' && styles.activeTab]}
          onPress={() => setActiveTab('rented')}
        >
          <Text
            variant="label"
            weight="medium"
            style={[
              styles.tabText,
              activeTab === 'rented' && styles.activeTabText,
            ]}
          >
            대여중
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'paused' && styles.activeTab]}
          onPress={() => setActiveTab('paused')}
        >
          <Text
            variant="label"
            weight="medium"
            style={[
              styles.tabText,
              activeTab === 'paused' && styles.activeTabText,
            ]}
          >
            일시정지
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
        ) : filteredListings.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text variant="body" weight="medium" style={styles.emptyTitle}>
              {activeTab === 'active' && '대여 가능한 물건이 없습니다'}
              {activeTab === 'rented' && '대여 중인 물건이 없습니다'}
              {activeTab === 'paused' && '일시정지된 물건이 없습니다'}
            </Text>
            <Text
              variant="label"
              color="secondary"
              align="center"
              style={styles.emptySubtitle}
            >
              새로운 대여 글을 작성해보세요
            </Text>
          </View>
        ) : (
          filteredListings.map((listing) => {
            const isActiveItem = activeTab === 'active';
            const status = isActiveItem ? '대여가능' : '대여중';

            return (
              <TouchableOpacity
                key={listing.itemId}
                style={styles.listItem}
                onPress={() => handleCardPress(listing.itemId)}
                activeOpacity={0.7}
              >
                <View style={styles.itemContent}>
                  <ListingImage
                    imageKey={listing.imageKey}
                    style={styles.itemImage}
                  />
                  <View style={styles.itemInfo}>
                    <View style={styles.titleRow}>
                      <Text
                        variant="body"
                        weight="semibold"
                        style={styles.itemTitle}
                        numberOfLines={2}
                      >
                        {listing.title}
                      </Text>
                      {/* 메뉴 버튼을 맨 우측에 배치 */}
                      <View style={styles.menuContainer}>
                        <TouchableOpacity
                          style={styles.menuButton}
                          onPress={(e) => {
                            e.stopPropagation();
                            handleMenuToggle(listing.itemId);
                          }}
                        >
                          <MoreVertical size={20} color="#6B7280" />
                        </TouchableOpacity>
                        {showMenu === listing.itemId && (
                          <View style={styles.menuDropdown}>
                            <TouchableOpacity
                              style={styles.menuItem}
                              onPress={(e) => {
                                e.stopPropagation();
                                setShowMenu(null);
                                handleEdit(listing.itemId.toString());
                              }}
                            >
                              <Text style={styles.menuText}>수정</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.menuItem, styles.lastMenuItem]}
                              onPress={(e) => {
                                e.stopPropagation();
                                setShowMenu(null);
                                handleDelete(listing.itemId.toString());
                              }}
                            >
                              <Text
                                style={[styles.menuText, styles.deleteText]}
                              >
                                삭제
                              </Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    </View>

                    <View style={styles.priceInfo}>
                      <Text
                        variant="body"
                        weight="semibold"
                        color="brand"
                        style={styles.dailyPrice}
                      >
                        {formatPrice(listing.dailyRentAmount)}원/일
                      </Text>
                    </View>

                    {!isActiveItem && 'renterName' in listing && (
                      <View style={styles.renterInfo}>
                        <Text
                          variant="caption"
                          weight="medium"
                          color="brand"
                          style={styles.renterText}
                        >
                          대여자: {String(listing.renterName)}
                        </Text>
                        <Text
                          variant="caption"
                          color="secondary"
                          style={styles.returnText}
                        >
                          반납일:{' '}
                          {'dueAt' in listing
                            ? new Date(
                                String(listing.dueAt)
                              ).toLocaleDateString('ko-KR')
                            : ''}
                        </Text>
                      </View>
                    )}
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
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {},
  cardActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    marginLeft: 4,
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
  deleteText: {
    color: '#EF4444',
  },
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
    lineHeight: 22,
  },
  priceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  dailyPrice: {},
  period: {
    marginLeft: 4,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  statText: {
    marginLeft: 2,
  },
  renterInfo: {
    backgroundColor: Colors.primaryLight,
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  renterText: {
    color: Colors.primaryDark,
  },
  returnText: {
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  toggleButton: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  toggleButtonText: {
    color: '#6B7280',
  },
  viewButton: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  viewButtonText: {
    color: Colors.primaryDark,
  },
});
