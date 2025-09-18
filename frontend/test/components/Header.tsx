import React from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackButton from './BackButton';
import AppText from './AppText';
import Colors, { ComponentColors } from '@/constants/Theme';

const Text = AppText;

interface HeaderProps {
  title?: React.ReactNode;
  left?: React.ReactNode;
  right?: React.ReactNode;
  showBack?: boolean;
}

export default function Header({
  title,
  left,
  right,
  showBack = false,
}: HeaderProps) {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.container}>
        <View style={styles.left}>{showBack ? <BackButton /> : left}</View>
        <View style={styles.titleWrapper}>
          {typeof title === 'string' ? (
            <Text variant="subtitle" weight="semibold" style={styles.title}>
              {title}
            </Text>
          ) : (
            title
          )}
        </View>
        <View style={styles.right}>{right}</View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    backgroundColor: Colors.background,
  },
  container: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: ComponentColors.card?.border ?? Colors.border,
  },
  left: {
    width: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: Colors.textPrimary,
  },
  right: {
    width: 56,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
});
