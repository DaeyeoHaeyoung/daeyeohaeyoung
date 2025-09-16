import React from 'react';
import { View, StyleSheet } from 'react-native';
import { CreditCard } from 'lucide-react-native';
import Colors from '@/constants/Theme';
import AppText from './AppText';

const Text = AppText;

interface AccountHighlightProps {
  accountNumber: string;
}

export default function AccountHighlight({ accountNumber }: AccountHighlightProps) {
  return (
    <View style={styles.accountHighlight}>
      <View style={styles.accountInfo}>
        <CreditCard size={20} color={Colors.primary} />
        <Text variant="body" weight="semibold" style={styles.accountTitle}>등록된 계좌</Text>
      </View>
      <Text variant="body" weight="medium" style={styles.accountNumber}>{accountNumber}</Text>
      <Text variant="caption" color="secondary" style={styles.accountNote}>대여료는 이 계좌로 입금됩니다</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  accountHighlight: {
    margin: 16,
    padding: 16,
    backgroundColor: Colors.primaryLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
  },
  accountInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  accountTitle: {
    color: Colors.primaryDark,
    marginLeft: 8,
  },
  accountNumber: {
    color: '#111827',
    marginBottom: 4,
  },
  accountNote: {},
});
