import 'react-native-get-random-values';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useNotification } from '../hooks/useNotification';

export default function RootLayout() {
  // 알림 초기화
  useNotification();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="splash" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="post/[id]" />
        <Stack.Screen name="chat-room/[id]" />
        <Stack.Screen name="qr-payment" />
        <Stack.Screen name="qr-return" />
        <Stack.Screen name="account-history" />
        <Stack.Screen name="my-rentals" />
        <Stack.Screen name="my-listings" />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="auto" />
    </GestureHandlerRootView>
  );
}
