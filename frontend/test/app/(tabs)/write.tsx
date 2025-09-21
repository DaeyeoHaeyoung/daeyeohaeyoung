import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, X, Plus } from 'lucide-react-native';
import { ComponentColors } from '@/constants/Theme';
import Button from '@/components/Button';
import Input from '@/components/Input';
import AppText from '@/components/AppText';
import Header from '@/components/Header';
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
  images: string[];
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
      lng: 126.9780,
    },
  });

  const handleSubmit = async () => {
    if (!form.title || !form.name || !form.dailyRentAmount || !form.damageCompAmount || !form.lateFeeAmt) {
      Alert.alert('알림', '필수 항목을 모두 입력해주세요.');
      return;
    }

    Alert.alert('게시글 등록', '대여 글을 등록하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '등록',
        onPress: async () => {
          setLoading(true);
          try {
            await createItem({
              title: form.title,
              name: form.name,
              description: form.description,
              dailyRentAmount: parseInt(form.dailyRentAmount),
              damageCompAmount: parseInt(form.damageCompAmount),
              lateFeeAmt: parseInt(form.lateFeeAmt),
              imageKey: form.images[0] ? `items/${Date.now()}-${form.name.replace(/\s+/g, '-').toLowerCase()}.jpg` : null,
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

  const addImage = () => {
    // 실제로는 이미지 선택 기능
    const sampleImages = [
      'https://images.pexels.com/photos/699558/pexels-photo-699558.jpeg?auto=compress&cs=tinysrgb&w=400',
      'https://images.pexels.com/photos/162553/keys-workshop-mechanic-tools-162553.jpeg?auto=compress&cs=tinysrgb&w=400',
      'https://images.pexels.com/photos/735911/pexels-photo-735911.jpeg?auto=compress&cs=tinysrgb&w=400',
    ];

    if (form.images.length < 5) {
      setForm((prev) => ({
        ...prev,
        images: [
          ...prev.images,
          sampleImages[prev.images.length % sampleImages.length],
        ],
      }));
    }
  };

  const removeImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header
        title="대여 글쓰기"
        right={
          <Button
            title={loading ? "등록 중..." : "완료"}
            onPress={handleSubmit}
            variant="primary"
            size="small"
            disabled={loading}
          />
        }
      />

      <ScrollView style={styles.form}>
        {/* 이미지 업로드 */}
        <View style={styles.section}>
          <Text variant="body" weight="semibold" style={styles.sectionTitle}>
            사진 ({form.images.length}/5)
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.imageContainer}>
              <TouchableOpacity
                style={styles.addImageButton}
                onPress={addImage}
              >
                <Camera size={24} color="#9CA3AF" />
                <Text
                  variant="body"
                  weight="medium"
                  style={styles.addImageText}
                >
                  사진 추가
                </Text>
              </TouchableOpacity>
              {form.images.map((image, index) => (
                <View key={index} style={styles.imageWrapper}>
                  <Image source={{ uri: image }} style={styles.selectedImage} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => removeImage(index)}
                  >
                    <X size={16} color="white" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>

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
  categoryContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  categoryButton: {
    borderRadius: 20,
  },
});
