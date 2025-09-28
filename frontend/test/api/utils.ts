/**
 * api/utils.ts
 * 이미지 처리 및 기타 유틸리티 함수들
 */

// SVG를 Blob으로 변환
export const svgToBlob = (svgString: string): Blob => {
  return new Blob([svgString], { type: 'image/svg+xml' });
};

// SVG를 PNG Blob으로 변환 (React Native 호환)
export const svgToPngBlob = async (svgString: string): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    try {
      // React Native 환경 체크
      if (typeof document === 'undefined') {
        // React Native에서는 SVG를 그대로 Blob으로 변환
        // 실제 앱에서는 react-native-svg나 다른 라이브러리 사용 권장
        console.log('🔄 [RN] SVG를 직접 Blob으로 변환 (개발용)');
        const svgBlob = new Blob([svgString], { type: 'image/svg+xml' });
        resolve(svgBlob);
        return;
      }

      // Web 환경에서는 Canvas 사용
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Canvas context를 생성할 수 없습니다.');
      }

      // Image 객체 생성
      const img = new Image();

      img.onload = () => {
        // Canvas 크기 설정
        canvas.width = img.width || 300;
        canvas.height = img.height || 150;

        // 배경을 흰색으로 설정
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // SVG 이미지를 Canvas에 그리기
        ctx.drawImage(img, 0, 0);

        // Canvas를 Blob으로 변환
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Canvas를 Blob으로 변환할 수 없습니다.'));
          }
        }, 'image/png');
      };

      img.onerror = () => {
        reject(new Error('SVG 이미지를 로드할 수 없습니다.'));
      };

      // SVG를 Data URL로 변환하여 Image에 설정
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(svgBlob);
      img.src = url;
    } catch (error) {
      reject(error);
    }
  });
};

// S3 이미지 업로드
export const uploadImageToS3 = async (
  presignedUrl: string,
  imageBlob: Blob
): Promise<void> => {
  const response = await fetch(presignedUrl, {
    method: 'PUT',
    body: imageBlob,
    headers: {
      'Content-Type': imageBlob.type || 'image/png',
    },
  });

  if (!response.ok) {
    throw new Error(`이미지 업로드 실패: ${response.status}`);
  }
};
