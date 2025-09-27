import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ChevronLeft,
  CreditCard,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react-native';
import Colors from '@/constants/Theme';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
import Button from '@/components/Button';
import { getTransactions, TransactionItem } from '@/api/bankVerification';
import { getAccountInfo } from '@/utils/accountMapping';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Text = AppText;

// 계좌 데이터 (동적으로 설정)
let accountData = {
  bankName: '한국은행',
  accountNumber: '0017432703013317',
  accountNumberMasked: '001****13317',
  accountHolderName: '길태운',
  balance: 99916004, // 최신 거래에서 가져오도록 수정
  lastUpdated: new Date().toLocaleString('ko-KR'),
};

export default function AccountInquiryScreen() {
  const router = useRouter();
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accountData, setAccountData] = useState({
    bankName: '한국은행',
    accountNumber: '0016304022571077',
    accountNumberMasked: '001****1077',
    accountHolderName: '길태은',
    balance: 99916004,
    lastUpdated: new Date().toLocaleString('ko-KR'),
  });

  // 실제 API로 거래내역 불러오기
  const loadTransactions = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await getTransactions(accountData.accountNumber);
      setTransactions(response.list);

      // 최신 잔액 업데이트
      if (response.list.length > 0) {
        accountData.balance = parseInt(
          response.list[0].transactionAfterBalance
        );
      }
    } catch (error: any) {
      console.error('거래내역 로드 실패:', error);
      setError('거래내역을 불러올 수 없습니다.');
    } finally {
      setLoading(false);
    }
  };

  // 계좌 정보 초기화
  const initializeAccountData = async () => {
    try {
      // 먼저 저장된 계좌 정보를 확인
      const storedAccountInfo = await AsyncStorage.getItem(
        'current_account_info'
      );

      if (storedAccountInfo) {
        const accountInfo = JSON.parse(storedAccountInfo);
        console.log('🔍 [ACCOUNT INQUIRY] 저장된 계좌 정보 사용:', accountInfo);

        const maskedAccountNumber = accountInfo.accountNumber.replace(
          /(\d{3})\d{4}(\d{4})/,
          '$1****$2'
        );

        setAccountData({
          bankName: '한국은행', // bankCode 001에 해당
          accountNumber: accountInfo.accountNumber,
          accountNumberMasked: maskedAccountNumber,
          accountHolderName: accountInfo.userName,
          balance: 99916004, // API에서 가져올 예정
          lastUpdated: new Date().toLocaleString('ko-KR'),
        });

        // 사용 후 저장된 정보 삭제
        await AsyncStorage.removeItem('current_account_info');
        return;
      }
    } catch (error) {
      console.error('❌ [ACCOUNT INQUIRY] 저장된 계좌 정보 로드 실패:', error);
    }

    // 저장된 정보가 없으면 기본 계좌번호 사용 (user33 계정)
    const defaultAccountNumber = '0016304022571077';
    const accountInfo = getAccountInfo(defaultAccountNumber);

    if (accountInfo) {
      const maskedAccountNumber = accountInfo.accountNo.replace(
        /(\d{3})\d{4}(\d{4})/,
        '$1****$2'
      );

      setAccountData({
        bankName: '한국은행', // bankCode 001에 해당
        accountNumber: accountInfo.accountNo,
        accountNumberMasked: maskedAccountNumber,
        accountHolderName: accountInfo.userName,
        balance: 99916004, // API에서 가져올 예정
        lastUpdated: new Date().toLocaleString('ko-KR'),
      });

      console.log('🔑 [ACCOUNT INQUIRY] 기본 계좌 정보 사용:', {
        accountNumber: accountInfo.accountNo,
        userName: accountInfo.userName,
        userKey: accountInfo.userKey,
        role: accountInfo.role,
      });
    }
  };

  // 컴포넌트 마운트 시 데이터 로드
  useEffect(() => {
    initializeAccountData();
    loadTransactions();
  }, []);

  // 새로고침 함수
  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await loadTransactions();
    setRefreshing(false);
  }, []);

  const formatAmount = (amount: number) => {
    return amount.toLocaleString('ko-KR');
  };

  const renderTransaction = (transaction: TransactionItem, index: number) => {
    const isDeposit = transaction.transactionType === '1'; // 1: 입금, 2: 출금

    return (
      <View
        key={`${transaction.transactionDate}-${transaction.transactionTime}-${index}`}
        style={styles.transactionItem}
      >
        <View style={styles.transactionIcon}>
          {isDeposit ? (
            <ArrowDownLeft size={20} color={Colors.success || '#22C55E'} />
          ) : (
            <ArrowUpRight size={20} color={Colors.error || '#EF4444'} />
          )}
        </View>

        <View style={styles.transactionContent}>
          <View style={styles.transactionHeader}>
            <Text style={styles.transactionDescription}>
              {transaction.transactionSummary}
            </Text>
            <Text
              style={[
                styles.transactionAmount,
                {
                  color: isDeposit
                    ? Colors.success || '#22C55E'
                    : Colors.error || '#EF4444',
                },
              ]}
            >
              {isDeposit ? '+' : '-'}
              {formatAmount(parseInt(transaction.transactionBalance))}원
            </Text>
          </View>

          <View style={styles.transactionDetails}>
            <Text style={styles.transactionCounterparty}>
              {transaction.transactionTypeName}
            </Text>
            <Text style={styles.transactionTime}>
              {transaction.transactionDate.replace(
                /(\d{4})(\d{2})(\d{2})/,
                '$1-$2-$3'
              )}{' '}
              {transaction.transactionTime.replace(
                /(\d{2})(\d{2})(\d{2})/,
                '$1:$2'
              )}
            </Text>
          </View>

          <Text style={styles.transactionBalance}>
            잔액 {formatAmount(parseInt(transaction.transactionAfterBalance))}원
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Header
        title="계좌 조회"
        left={
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ChevronLeft size={24} color="#333333" />
          </TouchableOpacity>
        }
      />

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* 계좌 정보 카드 */}
        <View style={styles.accountCard}>
          <View style={styles.accountHeader}>
            <CreditCard size={24} color={Colors.primary} />
            <Text style={styles.accountTitle}>
              {accountData.accountHolderName}님의 계좌
            </Text>
          </View>

          <View style={styles.accountInfo}>
            <Text style={styles.bankName}>{accountData.bankName}</Text>
            <Text style={styles.accountNumber}>
              {accountData.accountNumberMasked}
            </Text>
            <Text style={styles.balanceAmount}>
              {formatAmount(accountData.balance)}원
            </Text>
            <Text style={styles.lastUpdated}>
              최종 업데이트: {accountData.lastUpdated}
            </Text>
          </View>
        </View>

        {/* 거래 내역 */}
        <View style={styles.transactionSection}>
          <Text style={styles.sectionTitle}>거래 내역</Text>

          {loading && (
            <View style={styles.loadingContainer}>
              <Text>거래 내역을 불러오는 중...</Text>
            </View>
          )}

          {error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
              <Button
                title="다시 시도"
                onPress={loadTransactions}
                variant="primary"
                size="small"
              />
            </View>
          )}

          {!loading && !error && transactions.length === 0 && (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>거래 내역이 없습니다.</Text>
            </View>
          )}

          {!loading &&
            !error &&
            transactions.map((transaction, index) =>
              renderTransaction(transaction, index)
            )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  backButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  accountCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    marginTop: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  accountHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  accountTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginLeft: 8,
  },
  accountInfo: {
    marginBottom: 0,
  },
  bankName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  accountNumber: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 4,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#333333',
    marginTop: 12,
    marginBottom: 8,
  },
  lastUpdated: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  transactionSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 16,
  },
  transactionItem: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionContent: {
    flex: 1,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  transactionDescription: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333333',
    flex: 1,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  transactionDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  transactionCounterparty: {
    fontSize: 14,
    color: '#666666',
  },
  transactionTime: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  transactionBalance: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  errorContainer: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 14,
    color: '#DC2626',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});
