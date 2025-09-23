import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as forge from 'node-forge';

const PRIVATE_KEY_STORE_KEY = 'user_private_key';
const KEY_ID_STORE_KEY = 'user_key_id';

// 키 생성 중복 실행 방지 플래그
let isKeyGenerating = false;

export interface KeyPair {
  publicKey: string;
  privateKey: string;
}

export interface KeyRegistration {
  kid: string;
  algorithm: string;
  publicKeyPem: string;
}

/**
 * 비블로킹 RSA 키쌍 생성 (UI 반응성 유지)
 */
export async function generateKeyPair(): Promise<KeyPair> {
  try {
    console.log('🔐 [CRYPTO] 비블로킹 RSA 키쌍 생성 시작');

    // MessageQueue를 활용한 논블로킹 처리
    const keyPair = await generateKeyPairNonBlocking();

    console.log('🔧 [CRYPTO] 키쌍 객체 생성 완료, PEM 변환 시작');

    // PEM 변환도 청크 단위로 처리
    const publicKeyPem = await convertToPemNonBlocking(
      'public',
      keyPair.publicKey
    );
    console.log('🔧 [CRYPTO] 공개키 PEM 변환 완료');

    const privateKeyPem = await convertToPemNonBlocking(
      'private',
      keyPair.privateKey
    );
    console.log('🔧 [CRYPTO] 개인키 PEM 변환 완료');

    console.log('✅ [CRYPTO] 키쌍 생성 완료');
    console.log('🔑 [CRYPTO] 공개키 길이:', publicKeyPem.length);
    console.log('🔑 [CRYPTO] 개인키 길이:', privateKeyPem.length);

    return {
      publicKey: publicKeyPem,
      privateKey: privateKeyPem,
    };
  } catch (error) {
    console.error('❌ [CRYPTO] 키쌍 생성 실패:', error);
    throw new Error(
      `키쌍 생성에 실패했습니다: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

/**
 * 논블로킹 키 생성 (UI 스레드에 제어권 양보)
 */
async function generateKeyPairNonBlocking(): Promise<forge.pki.rsa.KeyPair> {
  // 이미 키 생성 중이면 대기
  if (isKeyGenerating) {
    console.log('⏳ [CRYPTO] 이미 키 생성 중 - 대기');
    throw new Error('키 생성이 이미 진행 중입니다');
  }

  return new Promise((resolve, reject) => {
    console.log('🔧 [CRYPTO] 논블로킹 키 생성 시작');
    isKeyGenerating = true;

    // 여러 단계로 나누어 처리
    let step = 0;
    const totalSteps = 5; // 단계 수 줄여서 빠르게

    const processStep = () => {
      if (step < totalSteps - 1) {
        step++;
        console.log(
          `🔄 [CRYPTO] 키 생성 진행률: ${Math.round(
            (step / totalSteps) * 100
          )}%`
        );

        // 다음 프레임에서 계속 처리 (UI 반응성 유지)
        setTimeout(processStep, 100);
      } else {
        // 마지막 단계: 실제 키 생성
        console.log('🔧 [CRYPTO] forge.pki.rsa.generateKeyPair 실행');

        forge.pki.rsa.generateKeyPair(
          {
            bits: 1024, // 테스트용 1024비트 (빠른 생성)
            e: 0x10001, // 65537
            workers: -1, // 사용 가능한 모든 워커 사용
          },
          (err, keyPair) => {
            isKeyGenerating = false; // 완료 플래그 해제

            if (err) {
              console.error(
                '🔧 [CRYPTO] forge.pki.rsa.generateKeyPair 에러:',
                err
              );
              reject(err);
            } else {
              console.log(
                '🔧 [CRYPTO] forge.pki.rsa.generateKeyPair 호출 완료'
              );
              resolve(keyPair);
            }
          }
        );
      }
    };

    // 처리 시작
    setTimeout(processStep, 10);
  });
}

/**
 * 논블로킹 PEM 변환
 */
async function convertToPemNonBlocking(
  type: 'public' | 'private',
  key: forge.pki.rsa.PublicKey | forge.pki.rsa.PrivateKey
): Promise<string> {
  return new Promise((resolve) => {
    // UI 스레드에 제어권 양보 후 변환
    setTimeout(() => {
      try {
        const pem =
          type === 'public'
            ? forge.pki.publicKeyToPem(key as forge.pki.rsa.PublicKey)
            : forge.pki.privateKeyToPem(key as forge.pki.rsa.PrivateKey);
        resolve(pem);
      } catch (error) {
        console.error(`❌ [CRYPTO] ${type} PEM 변환 실패:`, error);
        throw error;
      }
    }, 10);
  });
}

// 개인키 저장 (SecureStore)
export async function storePrivateKey(privateKey: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(PRIVATE_KEY_STORE_KEY, privateKey);
    console.log('✅ 개인키 SecureStore에 저장 완료');
  } catch (error) {
    console.error('❌ 개인키 저장 실패:', error);
    throw new Error(
      `개인키 저장 실패: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

// 개인키 불러오기 (SecureStore)
export async function getPrivateKey(): Promise<string | null> {
  try {
    const privateKey = await SecureStore.getItemAsync(PRIVATE_KEY_STORE_KEY);
    if (privateKey) {
      console.log('✅ 개인키 SecureStore에서 불러오기 완료');
    } else {
      console.log('⚠️ SecureStore에 개인키 없음');
    }
    return privateKey;
  } catch (error) {
    console.error('❌ 개인키 불러오기 실패:', error);
    throw new Error(
      `개인키 불러오기 실패: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

// 키 ID 저장 (SecureStore)
export async function storeKeyId(kid: any): Promise<void> {
  try {
    // 안전하게 문자열로 변환
    const kidString = typeof kid === 'string' ? kid : String(kid);
    console.log('💾 [CRYPTO] 키 ID 저장 시도:', typeof kid, kid);

    await SecureStore.setItemAsync(KEY_ID_STORE_KEY, kidString);
    console.log('✅ 키 ID SecureStore에 저장 완료');
  } catch (error) {
    console.error('❌ 키 ID 저장 실패:', error);
    throw new Error(
      `키 ID 저장 실패: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

// 키 ID 불러오기 (SecureStore)
export async function getKeyId(): Promise<string | null> {
  try {
    const kid = await SecureStore.getItemAsync(KEY_ID_STORE_KEY);
    if (kid) {
      console.log('✅ 키 ID SecureStore에서 불러오기 완료');
    } else {
      console.log('⚠️ SecureStore에 키 ID 없음');
    }
    return kid;
  } catch (error) {
    console.error('❌ 키 ID 불러오기 실패:', error);
    throw new Error(
      `키 ID 불러오기 실패: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

// 키쌍 및 키 ID 삭제 (로그아웃 시)
export async function deleteKeyPair(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(PRIVATE_KEY_STORE_KEY);
    await SecureStore.deleteItemAsync(KEY_ID_STORE_KEY);

    // 키 생성 플래그도 초기화
    isKeyGenerating = false;

    console.log('✅ 키쌍 및 키 ID SecureStore에서 삭제 완료');
  } catch (error) {
    console.error('❌ 키쌍 및 키 ID 삭제 실패:', error);
    throw new Error(
      `키쌍 및 키 ID 삭제 실패: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

// 키 강제 재생성 (개발/테스트용)
export async function forceRegenerateKeys(): Promise<void> {
  try {
    console.log('🔄 [CRYPTO] 키 강제 재생성 시작');

    // 기존 키 삭제
    await deleteKeyPair();

    console.log(
      '🗑️ [CRYPTO] 기존 키 삭제 완료 - 홈페이지 재진입 시 새로 생성됩니다'
    );
  } catch (error) {
    console.error('❌ [CRYPTO] 키 강제 재생성 실패:', error);
    throw error;
  }
}

// JSON Canonicalization Scheme (JCS) - RFC8785
export function canonicalizeJson(obj: any): string {
  // 재귀적으로 객체를 정규화
  if (obj === null || typeof obj !== 'object') {
    return JSON.stringify(obj);
  }

  if (Array.isArray(obj)) {
    const elements = obj.map((item) => canonicalizeJson(item));
    return `[${elements.join(',')}]`;
  }

  const keys = Object.keys(obj).sort();
  const properties = keys.map((key) => {
    const canonicalKey = JSON.stringify(key);
    const canonicalValue = canonicalizeJson(obj[key]);
    return `${canonicalKey}:${canonicalValue}`;
  });
  return `{${properties.join(',')}}`;
}

// SHA-256 해시 생성
export async function sha256Hash(data: string): Promise<string> {
  try {
    const digest = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      data,
      Crypto.CryptoEncoding.BASE64
    );
    return digest;
  } catch (error) {
    console.error('❌ SHA-256 해시 생성 실패:', error);
    throw new Error(
      `SHA-256 해시 생성 실패: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

// 개인키로 서명 (RSA-PSS SHA-256)
export async function signWithPrivateKey(
  privateKeyPem: string,
  payloadHash: string
): Promise<string> {
  try {
    // node-forge를 사용하여 RSA-PSS 서명
    const privateKey = forge.pki.privateKeyFromPem(privateKeyPem);

    // Base64로 인코딩된 해시를 바이트로 변환
    const hashBytes = forge.util.decode64(payloadHash);

    // RSA-PSS 서명 (SHA-256)
    const pss = forge.pss.create({
      md: forge.md.sha256.create(),
      mgf: forge.mgf.mgf1.create(forge.md.sha256.create()),
      saltLength: 32, // SHA-256 output length
    });

    const signature = privateKey.sign(hashBytes, pss);

    // 서명을 Base64URL로 인코딩
    const signatureBase64 = forge.util.encode64(signature);
    const signatureBase64Url = signatureBase64
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');

    return signatureBase64Url;
  } catch (error) {
    console.error('❌ 개인키로 서명 실패:', error);
    throw new Error(
      `개인키로 서명 실패: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}

// 공개키로 서명 검증 (RSA-PSS SHA-256)
export async function verifyWithPublicKey(
  publicKeyPem: string,
  payloadHash: string,
  signatureBase64Url: string
): Promise<boolean> {
  try {
    // Base64URL을 Base64로 변환
    const signatureBase64 = signatureBase64Url
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    // Padding 추가
    const padding = signatureBase64.length % 4;
    const signatureBase64Padded =
      signatureBase64 + '='.repeat(padding ? 4 - padding : 0);

    // 공개키와 서명을 바이트로 변환
    const publicKey = forge.pki.publicKeyFromPem(publicKeyPem);
    const signature = forge.util.decode64(signatureBase64Padded);
    const hashBytes = forge.util.decode64(payloadHash);

    // RSA-PSS 검증 (SHA-256)
    const pss = forge.pss.create({
      md: forge.md.sha256.create(),
      mgf: forge.mgf.mgf1.create(forge.md.sha256.create()),
      saltLength: 32, // SHA-256 output length
    });

    return publicKey.verify(hashBytes, signature, pss);
  } catch (error) {
    console.error('❌ 공개키로 서명 검증 실패:', error);
    throw new Error(
      `공개키로 서명 검증 실패: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
  }
}
