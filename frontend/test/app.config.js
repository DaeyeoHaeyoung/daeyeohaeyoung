import 'dotenv/config';

export default ({ config }) => ({
  ...config,
  name: '대여해영',
  slug: 'daeyeo-haeyoung',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  userInterfaceStyle: 'light',
  scheme: 'daeyeohaeyoung',
  splash: {
    image: './assets/images/icon.png',
    resizeMode: 'contain',
    backgroundColor: '#ffffff',
  },
  ios: {
    supportsTablet: true,
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        '이 앱은 근처 대여 물품을 찾기 위해 위치 정보가 필요합니다.',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        '이 앱은 근처 대여 물품을 찾기 위해 위치 정보가 필요합니다.',
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/images/icon.png',
      backgroundColor: '#ffffff',
    },
    permissions: ['ACCESS_FINE_LOCATION', 'ACCESS_COARSE_LOCATION'],
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-camera',
      {
        cameraPermission: 'Allow $(PRODUCT_NAME) to access your camera',
        microphonePermission: 'Allow $(PRODUCT_NAME) to access your microphone',
        recordAudioAndroid: true,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    // .env 파일에서 환경변수 주입
    apiBaseUrl: process.env.API_BASE_URL || 'http://j13b208.p.ssafy.io:8082',
    apiUrl: process.env.API_URL || 'http://j13b208.p.ssafy.io:8082/api',
    environment: process.env.NODE_ENV || 'development',
    bankUserKey:
      process.env.BANK_USER_KEY || '2684d655-d353-4a87-89f2-e0008db2adc9', // 은행 API 사용자 키
  },
});
