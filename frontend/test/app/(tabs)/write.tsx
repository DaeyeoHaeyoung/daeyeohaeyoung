import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ComponentColors } from '@/constants/Theme';
import Button from '@/components/Button';
import Input from '@/components/Input';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
import ImagePicker, { ImageData } from '@/components/ImagePicker';
import { createItem, ItemCreateRequest } from '@/api/itemApi';
import { useRouter } from 'expo-router';

const Text = AppText;

interface RentalForm {
  title: string;
  name: string;
  description: string;
  dailyRentAmount: string;
  damageCompAmount: string;
  lateFeeAmt: string;
  category: string;
  images: ImageData[];
  location: {
    lat: number;
    lng: number;
  };
}

const CATEGORIES = [
  '전자제품',
  '스포츠/레저',
  '캠핑용품',
  '공구/장비',
  '생활용품',
  '기타',
];

export default function WriteScreen() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const [form, setForm] = useState<RentalForm>({
    title: '',
    name: '',
    description: '',
    dailyRentAmount: '',
    damageCompAmount: '',
    lateFeeAmt: '',
    category: '',
    images: [],
    location: {
      lat: 37.5665, // 서울시 기본 위치
      lng: 126.978,
    },
  });

  const handleSubmit = async () => {
    if (
      !form.title ||
      !form.name ||
      !form.dailyRentAmount ||
      !form.damageCompAmount ||
      !form.lateFeeAmt
    ) {
      Alert.alert('알림', '필수 항목을 모두 입력해주세요.');
      return;
    }

    // 업로드 중인 이미지가 있는지 확인
    const hasUploadingImages = form.images.some((img) => img.key === null);
    if (hasUploadingImages) {
      Alert.alert('알림', '이미지 업로드가 완료될 때까지 기다려주세요.');
      return;
    }

    Alert.alert('게시글 등록', '대여 글을 등록하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '등록',
        onPress: async () => {
          setLoading(true);
          try {
            // 첫 번째 이미지의 key 사용 (업로드된 이미지가 있는 경우)
            const imageKey =
              form.images.length > 0 && form.images[0].key
                ? form.images[0].key
                : null;

            await createItem({
              title: form.title,
              name: form.name,
              description: form.description,
              dailyRentAmount: parseInt(form.dailyRentAmount),
              damageCompAmount: parseInt(form.damageCompAmount),
              lateFeeAmt: parseInt(form.lateFeeAmt),
              imageKey,
              location: form.location,
            });

            Alert.alert('완료', '대여 글이 등록되었습니다.', [
              {
                text: '확인',
                onPress: () => router.back(),
              },
            ]);
          } catch (error) {
            Alert.alert('오류', '게시글 등록에 실패했습니다.');
            console.error('게시글 등록 실패:', error);
          } finally {
            setLoading(false);
          }
        },
      },
    ]);
  };

  const handleImagesChange = (images: ImageData[]) => {
    setForm((prev) => ({ ...prev, images }));
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header
        title="대여 글쓰기"
        right={
          <Button
            title={loading ? '등록 중...' : '완료'}
            onPress={handleSubmit}
            variant="primary"
            size="small"
            disabled={loading}
          />
        }
      />

      <ScrollView style={styles.form}>
        {/* 이미지 업로드 */}
        <ImagePicker
          images={form.images}
          onImagesChange={handleImagesChange}
          maxImages={5}
          title="사진"
        />

        {/* 제목 */}
        <View style={styles.section}>
          <Input
            label="제목"
            placeholder="대여할 물건의 제목을 입력하세요"
            value={form.title}
            onChangeText={(text) =>
              setForm((prev) => ({ ...prev, title: text }))
            }
            maxLength={50}
            required
          />
        </View>

        {/* 제품명 */}
        <View style={styles.section}>
          <Input
            label="제품명"
            placeholder="대여할 물건의 제품명을 입력하세요"
            value={form.name}
            onChangeText={(text) =>
              setForm((prev) => ({ ...prev, name: text }))
            }
            maxLength={50}
            required
          />
        </View>

        {/* 카테고리 */}
        <View style={styles.section}>
          <Text variant="body" weight="semibold" style={styles.sectionTitle}>
            카테고리
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.categoryContainer}>
              {CATEGORIES.map((category) => (
                <Button
                  key={category}
                  title={category}
                  onPress={() => setForm((prev) => ({ ...prev, category }))}
                  variant={form.category === category ? 'primary' : 'secondary'}
                  size="small"
                  style={styles.categoryButton}
                />
              ))}
            </View>
          </ScrollView>
        </View>

        {/* 일일 대여료 */}
        <View style={styles.section}>
          <Input
            label="일일 대여료"
            placeholder="0"
            value={form.dailyRentAmount}
            onChangeText={(text) =>
              setForm((prev) => ({ ...prev, dailyRentAmount: text }))
            }
            keyboardType="numeric"
            variant="price"
            suffix="원/일"
            required
          />
        </View>

        {/* 손해배상금 */}
        <View style={styles.section}>
          <Input
            label="손해배상금"
            placeholder="0"
            value={form.damageCompAmount}
            onChangeText={(text) =>
              setForm((prev) => ({ ...prev, damageCompAmount: text }))
            }
            keyboardType="numeric"
            variant="price"
            suffix="원"
            required
          />
        </View>

        {/* 연체료 */}
        <View style={styles.section}>
          <Input
            label="연체료"
            placeholder="0"
            value={form.lateFeeAmt}
            onChangeText={(text) =>
              setForm((prev) => ({ ...prev, lateFeeAmt: text }))
            }
            keyboardType="numeric"
            variant="price"
            suffix="원/일"
            required
          />
        </View>

        {/* 설명 */}
        <View style={styles.section}>
          <Input
            label="상세 설명"
            placeholder="대여할 물건에 대한 자세한 설명을 입력하세요"
            value={form.description}
            onChangeText={(text) =>
              setForm((prev) => ({ ...prev, description: text }))
            }
            multiline
            height={120}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  form: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  categoryContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  categoryButton: {
    borderRadius: 20,
  },
});
