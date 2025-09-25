/**
 * 파일 업로드 관련 API 함수들
 */

import { postRequest, getRequest } from './requests';

// Presigned URL 응답 타입
export interface PresignResponse {
  key: string;
  url: string;
}

// 업로드 Presign 요청 타입
export interface UploadPresignRequest {
  userId: number;
  filename: string;
}

// 사진 URL 응답 타입
export interface PhotoUrlResponse {
  key: string;
  url: string;
}

interface ApiResponse<T> {
  code: string;
  message: string;
  data: T;
}

/**
 * 업로드용 Presigned URL 발급
 */
export const getUploadPresignedUrl = async (
  userId: number,
  filename: string
): Promise<PresignResponse> => {
  const response = await postRequest<
    ApiResponse<PresignResponse>,
    UploadPresignRequest
  >('/files/presign-upload', { userId, filename });
  return response.data;
};

/**
 * S3에 파일 업로드 (Presigned URL 사용)
 */
export const uploadFileToS3 = async (
  presignedUrl: string,
  file: Blob,
  contentType: string
): Promise<void> => {
  const response = await fetch(presignedUrl, {
    method: 'PUT',
    body: file,
    headers: {
      'Content-Type': contentType,
    },
  });

  if (!response.ok) {
    throw new Error(
      `파일 업로드 실패: ${response.status} ${response.statusText}`
    );
  }
};

/**
 * 저장된 key로 사진 URL 조회
 */
export const getPhotoUrl = async (key: string): Promise<PhotoUrlResponse> => {
  const response = await getRequest<ApiResponse<PhotoUrlResponse>>(
    `/files/photo-url?key=${encodeURIComponent(key)}`
  );
  return response.data;
};

/**
 * 파일을 S3에 업로드하고 key 반환
 */
export const uploadImage = async (
  userId: number,
  imageUri: string,
  filename: string
): Promise<string> => {
  try {
    // 1. Presigned URL 발급
    const presignResponse = await getUploadPresignedUrl(userId, filename);

    // 2. 이미지 파일을 Blob으로 변환
    const response = await fetch(imageUri);
    const blob = await response.blob();

    // 3. S3에 업로드
    await uploadFileToS3(presignResponse.url, blob, blob.type || 'image/jpeg');

    // 4. 업로드된 파일의 key 반환
    return presignResponse.key;
  } catch (error) {
    console.error('이미지 업로드 실패:', error);
    throw error;
  }
};
