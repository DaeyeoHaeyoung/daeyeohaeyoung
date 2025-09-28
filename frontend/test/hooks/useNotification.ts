import { useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { useAuth } from '../stores/authStore';
import { config } from '../config/environment';
import messaging from '@react-native-firebase/messaging';

// 알림 핸들러 설정
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const useNotification = () => {
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const { accessToken } = useAuth();

  // FCM 권한 요청 및 토큰 획득
  const registerForPushNotificationsAsync = async () => {
    try {
      // Android 알림 채널 설정
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }

      // Development Build에서도 동작하도록 수정
      console.log('🔔 기기 상태:', {
        isDevice: Device.isDevice,
        platform: Platform.OS,
      });

      // FCM 권한 요청
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (!enabled) {
        console.log('❌ FCM 권한이 거부되었습니다.');
        return null;
      }

      // FCM 토큰 획득 (임시: Device Push Token 사용)
      try {
        const fcmToken = await messaging().getToken();
        console.log('🔔 FCM Token:', fcmToken);
        return fcmToken;
      } catch (error) {
        console.log('FCM 사용 불가, Device Push Token 사용');
        const { data: deviceToken } =
          await Notifications.getDevicePushTokenAsync();
        console.log('🔔 Device Push Token:', deviceToken);
        return deviceToken;
      }
    } catch (error) {
      console.error('❌ FCM Token 획득 실패:', error);
      return null;
    }
  };

  // 백엔드에 FCM 토큰 등록
  const registerTokenToBackend = async (pushToken: string) => {
    try {
      const deviceType = Platform.OS === 'ios' ? 'IOS' : 'ANDROID';
      const queryParams = new URLSearchParams({
        token: pushToken,
        deviceType: deviceType,
        isActive: 'true',
      });

      const response = await fetch(
        `${config.apiUrl}/v1/notification/users?${queryParams}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (response.ok) {
        console.log('✅ FCM 토큰 등록 성공');
        return true;
      } else {
        console.error('❌ FCM 토큰 등록 실패:', response.status);
        return false;
      }
    } catch (error) {
      console.error('❌ FCM 토큰 등록 오류:', error);
      return false;
    }
  };

  // FCM 알림 수신 리스너 설정
  const setupNotificationListeners = () => {
    // 포그라운드에서 알림 수신 시
    const unsubscribeForeground = messaging().onMessage(
      async (remoteMessage) => {
        console.log('🔔 포그라운드 FCM 알림 수신:', remoteMessage);
        // 포그라운드에서 알림 표시
        await Notifications.scheduleNotificationAsync({
          content: {
            title: remoteMessage.notification?.title || '알림',
            body:
              remoteMessage.notification?.body || '새로운 메시지가 있습니다.',
            data: remoteMessage.data,
          },
          trigger: null,
        });
      }
    );

    // 백그라운드에서 알림 탭 시
    const unsubscribeBackground = messaging().onNotificationOpenedApp(
      (remoteMessage) => {
        console.log('🔔 백그라운드 FCM 알림 탭됨:', remoteMessage);
        if (remoteMessage.data?.chatRoomId) {
          console.log('채팅방으로 이동:', remoteMessage.data.chatRoomId);
        }
      }
    );

    // 앱이 종료된 상태에서 알림으로 앱 실행
    messaging()
      .getInitialNotification()
      .then((remoteMessage) => {
        if (remoteMessage) {
          console.log('🔔 앱 종료 상태에서 FCM 알림으로 실행:', remoteMessage);
        }
      });

    return () => {
      unsubscribeForeground();
      unsubscribeBackground();
    };
  };

  // 알림 설정 변경
  const updateNotificationSettings = async (isActive: boolean) => {
    try {
      const response = await fetch(
        `${config.apiUrl}/v1/notification/users/disable`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            isActive: isActive,
          }),
        }
      );

      if (response.ok) {
        console.log(
          '✅ 알림 설정 변경 성공:',
          isActive ? '활성화' : '비활성화'
        );
        return true;
      } else {
        console.error('❌ 알림 설정 변경 실패:', response.status);
        return false;
      }
    } catch (error) {
      console.error('❌ 알림 설정 변경 오류:', error);
      return false;
    }
  };

  useEffect(() => {
    const initializeNotifications = async () => {
      console.log('🔔 [DEBUG] 토큰 상태 확인:', {
        token: accessToken ? 'exists' : 'null',
        tokenLength: accessToken?.length,
      });

      if (!accessToken) {
        console.log('🔔 로그인 토큰이 없어서 알림 초기화를 건너뜁니다.');
        return;
      }

      console.log('🔔 알림 초기화 시작...');

      // 1. FCM 권한 요청 및 토큰 획득
      const pushToken = await registerForPushNotificationsAsync();
      if (pushToken) {
        setFcmToken(pushToken);

        // 2. 백엔드에 토큰 등록
        const success = await registerTokenToBackend(pushToken);
        if (success) {
          console.log('✅ FCM 알림 초기화 완료');
        }
      }

      // 3. 알림 리스너 설정
      const cleanup = setupNotificationListeners();
      return cleanup;
    };

    initializeNotifications();
  }, [accessToken]);

  return {
    fcmToken,
    registerForPushNotificationsAsync,
    registerTokenToBackend,
    updateNotificationSettings,
  };
};
