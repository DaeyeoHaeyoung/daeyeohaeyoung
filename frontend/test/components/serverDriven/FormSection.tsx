import React from 'react';
import { View, StyleSheet } from 'react-native';
import AppText from '@/components/AppText';
import Input from '@/components/Input';
import { FormSectionProps } from './types';
import { useFormContext } from './FormContext';

const Text = AppText;

// 숫자 포맷팅 유틸리티 함수
const formatNumberWithCommas = (value: string): string => {
  const numericValue = value.replace(/[^0-9]/g, '');
  if (!numericValue) return '';
  return Number(numericValue).toLocaleString();
};

export default function FormSection({ title, fields }: FormSectionProps) {
  const { formData, updateField } = useFormContext();

  const handleFieldChange = (
    fieldId: string,
    value: string,
    fieldType: string
  ) => {
    if (fieldType === 'price') {
      const formatted = formatNumberWithCommas(value);
      updateField(fieldId, formatted);
    } else {
      updateField(fieldId, value);
    }
  };

  const getInputVariant = (fieldType: string) => {
    switch (fieldType) {
      case 'price':
        return 'price';
      default:
        return undefined;
    }
  };

  const getKeyboardType = (fieldType: string) => {
    switch (fieldType) {
      case 'price':
      case 'number':
        return 'numeric';
      case 'email':
        return 'email-address';
      default:
        return 'default';
    }
  };

  return (
    <View style={styles.container}>
      {title && <Text style={styles.title}>{title}</Text>}

      {fields.map((field) => (
        <View key={field.id} style={styles.fieldContainer}>
          <Input
            label={field.label}
            placeholder={field.placeholder}
            value={formData[field.id] || ''}
            onChangeText={(text) =>
              handleFieldChange(field.id, text, field.type)
            }
            keyboardType={getKeyboardType(field.type)}
            variant={getInputVariant(field.type)}
            suffix={field.suffix}
            maxLength={field.maxLength}
            multiline={field.multiline}
            height={field.height}
            required={field.required}
            secureTextEntry={field.type === 'password'}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  fieldContainer: {
    marginBottom: 16,
  },
});
