import Constants from 'expo-constants';

export interface AppConfig {
  apiBaseUrl: string;
  apiUrl: string;
  environment: string;
  bankUserKey: string;
}

// Expo 권장 방식: Constants.expoConfig.extra에서 환경변수 가져오기
const { apiBaseUrl, apiUrl, environment, bankUserKey } =
  Constants.expoConfig?.extra ?? {};

export const config: AppConfig = {
  apiBaseUrl: apiBaseUrl || 'http://j13b208.p.ssafy.io:8082',
  apiUrl: apiUrl || 'http://j13b208.p.ssafy.io:8082/api',
  environment: environment || 'development',
  bankUserKey: bankUserKey || '2684d655-d353-4a87-89f2-e0008db2adc9', // 기본값으로 하드코딩된 값 사용
};

// 개발 시 설정 정보 로그 출력
if (__DEV__) {
  console.log('🔧 [CONFIG] App Configuration (Expo 권장 방식):', {
    environment: config.environment,
    apiBaseUrl: config.apiBaseUrl,
    apiUrl: config.apiUrl,
    bankUserKey: config.bankUserKey.substring(0, 8) + '...', // 보안상 일부만 로그
  });
  console.log(
    '🌐 [CONFIG] Constants.expoConfig?.extra:',
    Constants.expoConfig?.extra
  );
}

export default config;
