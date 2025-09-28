import React, { useState, useEffect } from 'react';
import { View, Text, Switch, StyleSheet, Alert } from 'react-native';
import { useNotification } from '../hooks/useNotification';

interface NotificationSettingsProps {
  style?: any;
}

export const NotificationSettings: React.FC<NotificationSettingsProps> = ({
  style,
}) => {
  const [isEnabled, setIsEnabled] = useState(true);
  const { fcmToken, updateNotificationSettings } = useNotification();

  const toggleNotification = async (value: boolean) => {
    try {
      const success = await updateNotificationSettings(value);
      if (success) {
        setIsEnabled(value);
        Alert.alert(
          '알림 설정',
          value ? '알림이 활성화되었습니다.' : '알림이 비활성화되었습니다.'
        );
      } else {
        Alert.alert('오류', '알림 설정 변경에 실패했습니다.');
      }
    } catch (error) {
      console.error('알림 설정 변경 오류:', error);
      Alert.alert('오류', '알림 설정 변경 중 오류가 발생했습니다.');
    }
  };

  return (
    <View style={[styles.container, style]}>
      <Text style={styles.title}>알림 설정</Text>

      <View style={styles.settingRow}>
        <Text style={styles.label}>푸시 알림</Text>
        <Switch
          value={isEnabled}
          onValueChange={toggleNotification}
          trackColor={{ false: '#767577', true: '#81b0ff' }}
          thumbColor={isEnabled ? '#f5dd4b' : '#f4f3f4'}
        />
      </View>

      {fcmToken && (
        <View style={styles.tokenContainer}>
          <Text style={styles.tokenLabel}>FCM 토큰 상태:</Text>
          <Text style={styles.tokenText}>{fcmToken.substring(0, 20)}...</Text>
        </View>
      )}

      <Text style={styles.description}>
        알림을 받으면 새로운 채팅 메시지나 대여 관련 업데이트를 확인할 수
        있습니다.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 10,
    margin: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  label: {
    fontSize: 16,
    color: '#333',
  },
  tokenContainer: {
    marginBottom: 15,
    padding: 10,
    backgroundColor: '#f5f5f5',
    borderRadius: 5,
  },
  tokenLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  tokenText: {
    fontSize: 12,
    color: '#999',
    fontFamily: 'monospace',
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});
