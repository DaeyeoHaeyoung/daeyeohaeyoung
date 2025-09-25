import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Camera, X } from 'lucide-react-native';
import * as ImagePickerExpo from 'expo-image-picker';
import AppText from '@/components/AppText';
import { uploadImage } from '@/api/fileApi';
import { useUser } from '@/stores/userStore';

const Text = AppText;

export interface ImageData {
  uri: string;
  key: string | null; // S3에 업로드된 후의 key
}

interface ImagePickerProps {
  images: ImageData[];
  onImagesChange: (images: ImageData[]) => void;
  maxImages?: number;
  title?: string;
}

export default function ImagePicker({
  images,
  onImagesChange,
  maxImages = 5,
  title = '사진',
}: ImagePickerProps) {
  const { currentUser } = useUser();
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

  // 권한 요청
  const requestPermission = async () => {
    const { status } =
      await ImagePickerExpo.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('권한 필요', '갤러리 접근 권한이 필요합니다.');
      return false;
    }
    return true;
  };

  // 이미지 선택 및 업로드
  const pickImage = async () => {
    if (images.length >= maxImages) {
      Alert.alert('알림', `최대 ${maxImages}장까지 선택할 수 있습니다.`);
      return;
    }

    const hasPermission = await requestPermission();
    if (!hasPermission) return;

    try {
      const result = await ImagePickerExpo.launchImageLibraryAsync({
        mediaTypes: ImagePickerExpo.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];

        // 임시로 이미지를 목록에 추가 (업로드 중 상태)
        const tempImage: ImageData = {
          uri: asset.uri,
          key: null,
        };

        const newImages = [...images, tempImage];
        onImagesChange(newImages);

        // 업로드 시작
        const uploadIndex = images.length;
        setUploadingIndex(uploadIndex);

        try {
          // 파일명 생성
          const timestamp = Date.now();
          const extension = asset.uri.split('.').pop() || 'jpg';
          const filename = `item_${timestamp}.${extension}`;

          // S3에 업로드
          const uploadedKey = await uploadImage(
            currentUser.id,
            asset.uri,
            filename
          );

          // 업로드 완료 후 key 업데이트
          const updatedImages = newImages.map((img, index) =>
            index === uploadIndex ? { ...img, key: uploadedKey } : img
          );
          onImagesChange(updatedImages);

          console.log('✅ [IMAGE] 이미지 업로드 성공:', uploadedKey);
        } catch (error) {
          console.error('❌ [IMAGE] 이미지 업로드 실패:', error);

          // 업로드 실패 시 해당 이미지 제거
          const failedImages = newImages.filter(
            (_, index) => index !== uploadIndex
          );
          onImagesChange(failedImages);

          Alert.alert(
            '업로드 실패',
            '이미지 업로드에 실패했습니다. 다시 시도해주세요.'
          );
        } finally {
          setUploadingIndex(null);
        }
      }
    } catch (error) {
      console.error('❌ [IMAGE] 이미지 선택 실패:', error);
      Alert.alert('오류', '이미지 선택에 실패했습니다.');
    }
  };

  // 이미지 제거
  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    onImagesChange(newImages);
  };

  return (
    <View style={styles.container}>
      <Text variant="body" weight="semibold" style={styles.title}>
        {title} ({images.length}/{maxImages})
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.imageContainer}>
          {/* 이미지 추가 버튼 */}
          <TouchableOpacity
            style={styles.addImageButton}
            onPress={pickImage}
            disabled={images.length >= maxImages}
          >
            <Camera
              size={24}
              color={images.length >= maxImages ? '#D1D5DB' : '#9CA3AF'}
            />
            <Text
              variant="caption"
              weight="medium"
              style={[
                styles.addImageText,
                { color: images.length >= maxImages ? '#D1D5DB' : '#9CA3AF' },
              ]}
            >
              사진 추가
            </Text>
          </TouchableOpacity>

          {/* 선택된 이미지들 */}
          {images.map((image, index) => (
            <View key={index} style={styles.imageWrapper}>
              <Image source={{ uri: image.uri }} style={styles.selectedImage} />

              {/* 업로드 중 표시 */}
              {uploadingIndex === index && (
                <View style={styles.uploadingOverlay}>
                  <ActivityIndicator size="small" color="white" />
                  <Text
                    variant="caption"
                    color="inverse"
                    style={styles.uploadingText}
                  >
                    업로드 중...
                  </Text>
                </View>
              )}

              {/* 업로드 완료 표시 */}
              {image.key && uploadingIndex !== index && (
                <View style={styles.uploadedBadge}>
                  <Text
                    variant="caption"
                    color="inverse"
                    style={styles.uploadedText}
                  >
                    ✓
                  </Text>
                </View>
              )}

              {/* 삭제 버튼 */}
              <TouchableOpacity
                style={styles.removeImageButton}
                onPress={() => removeImage(index)}
                disabled={uploadingIndex === index}
              >
                <X size={16} color="white" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
  },
  title: {
    marginBottom: 12,
  },
  imageContainer: {
    flexDirection: 'row',
  },
  addImageButton: {
    width: 80,
    height: 80,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  addImageText: {
    marginTop: 4,
    fontSize: 11,
  },
  imageWrapper: {
    position: 'relative',
    marginRight: 8,
  },
  selectedImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadingText: {
    marginTop: 4,
    fontSize: 10,
  },
  uploadedBadge: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: '#10B981',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadedText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  removeImageButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
