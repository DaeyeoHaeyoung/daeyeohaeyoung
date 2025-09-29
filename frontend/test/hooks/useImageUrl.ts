import { useState, useEffect } from 'react';
import { getPhotoUrl } from '@/api/fileApi';

/**
 * S3 키를 presigned URL로 변환하는 커스텀 훅
 * @param imageKey S3 이미지 키 (null이면 URL 발급하지 않음)
 * @returns { imageUrl: string | null, loading: boolean, error: string | null }
 */
export const useImageUrl = (imageKey: string | null | undefined) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!imageKey) {
      setImageUrl(null);
      setLoading(false);
      setError(null);
      return;
    }

    // 이미 완전한 URL인 경우 (http 또는 https로 시작)
    if (imageKey.startsWith('http://') || imageKey.startsWith('https://')) {
      setImageUrl(imageKey);
      setLoading(false);
      setError(null);
      return;
    }

    // S3 키인 경우 presigned URL 발급
    const fetchImageUrl = async () => {
      setLoading(true);
      setError(null);

      try {
        console.log('🖼️ [IMAGE URL] presigned URL 발급 시작:', imageKey);
        const response = await getPhotoUrl(imageKey);
        setImageUrl(response.url);
        console.log('✅ [IMAGE URL] presigned URL 발급 성공:', response.url);
      } catch (err) {
        console.error('❌ [IMAGE URL] presigned URL 발급 실패:', err);
        setError(err instanceof Error ? err.message : 'URL 발급 실패');
        setImageUrl(null);
      } finally {
        setLoading(false);
      }
    };

    fetchImageUrl();
  }, [imageKey]);

  return { imageUrl, loading, error };
};

/**
 * 여러 S3 키들을 presigned URL로 변환하는 커스텀 훅
 * @param imageKeys S3 이미지 키 배열
 * @returns { imageUrls: (string | null)[], loading: boolean, errors: (string | null)[] }
 */
export const useMultipleImageUrls = (
  imageKeys: (string | null | undefined)[]
) => {
  const [imageUrls, setImageUrls] = useState<(string | null)[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<(string | null)[]>([]);

  useEffect(() => {
    if (!imageKeys || imageKeys.length === 0) {
      setImageUrls([]);
      setLoading(false);
      setErrors([]);
      return;
    }

    const fetchImageUrls = async () => {
      setLoading(true);
      const urls: (string | null)[] = [];
      const errs: (string | null)[] = [];

      for (let i = 0; i < imageKeys.length; i++) {
        const imageKey = imageKeys[i];

        if (!imageKey) {
          urls.push(null);
          errs.push(null);
          continue;
        }

        // 이미 완전한 URL인 경우
        if (imageKey.startsWith('http://') || imageKey.startsWith('https://')) {
          urls.push(imageKey);
          errs.push(null);
          continue;
        }

        // S3 키인 경우 presigned URL 발급
        try {
          console.log(
            `🖼️ [IMAGE URL] presigned URL 발급 시작 [${i}]:`,
            imageKey
          );
          const response = await getPhotoUrl(imageKey);
          urls.push(response.url);
          errs.push(null);
          console.log(
            `✅ [IMAGE URL] presigned URL 발급 성공 [${i}]:`,
            response.url
          );
        } catch (err) {
          console.error(`❌ [IMAGE URL] presigned URL 발급 실패 [${i}]:`, err);
          urls.push(null);
          errs.push(err instanceof Error ? err.message : 'URL 발급 실패');
        }
      }

      setImageUrls(urls);
      setErrors(errs);
      setLoading(false);
    };

    fetchImageUrls();
  }, [JSON.stringify(imageKeys)]); // 배열 내용이 변경될 때만 재실행

  return { imageUrls, loading, errors };
};
