// AsyncStorage 초기화 스크립트
import AsyncStorage from '@react-native-async-storage/async-storage';

const clearAllStorage = async () => {
  try {
    console.log('🧹 AsyncStorage 초기화 시작...');

    // 모든 키 가져오기
    const keys = await AsyncStorage.getAllKeys();
    console.log('📋 저장된 키들:', keys);

    // 모든 데이터 삭제
    await AsyncStorage.multiRemove(keys);
    console.log('✅ AsyncStorage 초기화 완료!');

    // 특정 스토어 키들만 삭제 (선택사항)
    await AsyncStorage.removeItem('auth-store');
    await AsyncStorage.removeItem('user-store');
    console.log('✅ 인증 관련 스토어 삭제 완료!');
  } catch (error) {
    console.error('❌ AsyncStorage 초기화 실패:', error);
  }
};

// 실행
clearAllStorage();
