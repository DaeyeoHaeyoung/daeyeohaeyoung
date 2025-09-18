import React, { forwardRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  TextInputProps,
} from 'react-native';
import Colors from '@/constants/Theme';

interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  placeholder?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  error?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  variant?: 'default' | 'filled' | 'rounded' | 'price';
  suffix?: string;
  prefix?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onRightIconPress?: () => void;
  containerStyle?: any;
  inputStyle?: any;
  multiline?: boolean;
  height?: number;
  maxLength?: number;
}

const Input = forwardRef<TextInput, InputProps>(
  (
    {
      label,
      placeholder,
      value,
      onChangeText,
      error,
      helperText,
      required = false,
      disabled = false,
      variant = 'default',
      suffix,
      prefix,
      leftIcon,
      rightIcon,
      onRightIconPress,
      containerStyle,
      inputStyle,
      multiline = false,
      height,
      maxLength,
      keyboardType,
      secureTextEntry,
      editable = true,
      ...rest
    },
    ref
  ) => {
    const getInputContainerStyle = () => {
      switch (variant) {
        case 'filled':
          return [
            styles.inputContainer,
            styles.filledContainer,
            error && styles.errorContainer,
            disabled && styles.disabledContainer,
          ];
        case 'rounded':
          return [
            styles.inputContainer,
            styles.roundedContainer,
            error && styles.errorContainer,
            disabled && styles.disabledContainer,
          ];
        case 'price':
          return [
            styles.inputContainer,
            styles.priceContainer,
            error && styles.errorContainer,
            disabled && styles.disabledContainer,
          ];
        default:
          return [
            styles.inputContainer,
            styles.defaultContainer,
            error && styles.errorContainer,
            disabled && styles.disabledContainer,
          ];
      }
    };

    const getInputStyle = () => {
      const baseStyle = [
        styles.input,
        multiline && styles.multilineInput,
        height && { height },
        disabled && styles.disabledInput,
        inputStyle,
      ];

      if (variant === 'price') {
        return [...baseStyle, styles.priceInput];
      }

      return baseStyle;
    };

    return (
      <View style={[styles.container, containerStyle]}>
        {/* Label */}
        {label && (
          <Text style={styles.label}>
            {label}
            {required && <Text style={styles.required}> *</Text>}
          </Text>
        )}

        {/* Input Container */}
        <View style={getInputContainerStyle()}>
          {/* Left Icon */}
          {leftIcon && <View style={styles.leftIcon}>{leftIcon}</View>}

          {/* Prefix */}
          {prefix && <Text style={styles.prefix}>{prefix}</Text>}

          {/* Input */}
          <TextInput
            ref={ref}
            style={getInputStyle()}
            placeholder={placeholder}
            placeholderTextColor={disabled ? '#D1D5DB' : '#9CA3AF'}
            value={value}
            onChangeText={onChangeText}
            editable={editable && !disabled}
            multiline={multiline}
            textAlignVertical={multiline ? 'top' : 'center'}
            maxLength={maxLength}
            keyboardType={keyboardType}
            secureTextEntry={secureTextEntry}
            {...rest}
          />

          {/* Suffix */}
          {suffix && <Text style={styles.suffix}>{suffix}</Text>}

          {/* Right Icon */}
          {rightIcon && (
            <TouchableOpacity
              onPress={onRightIconPress}
              disabled={!onRightIconPress}
              style={styles.rightIcon}
            >
              {rightIcon}
            </TouchableOpacity>
          )}
        </View>

        {/* Helper Text / Error */}
        {(helperText || error) && (
          <Text style={[styles.helperText, error && styles.errorText]}>
            {error || helperText}
          </Text>
        )}
      </View>
    );
  }
);

Input.displayName = 'Input';

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  required: {
    color: '#EF4444',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  defaultContainer: {
    borderColor: '#D1D5DB',
  },
  filledContainer: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  roundedContainer: {
    borderColor: '#E5E7EB',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  priceContainer: {
    borderColor: '#D1D5DB',
    borderRadius: 8,
  },
  errorContainer: {
    borderColor: '#EF4444',
  },
  disabledContainer: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
    padding: 0,
    margin: 0,
  },
  multilineInput: {
    minHeight: 40,
    maxHeight: 120,
    textAlignVertical: 'top',
  },
  priceInput: {
    textAlign: 'left',
  },
  disabledInput: {
    color: '#9CA3AF',
  },
  leftIcon: {
    marginRight: 8,
  },
  rightIcon: {
    marginLeft: 8,
    padding: 4,
  },
  prefix: {
    fontSize: 16,
    color: '#6B7280',
    marginRight: 8,
  },
  suffix: {
    fontSize: 16,
    color: '#6B7280',
    marginLeft: 8,
  },
  helperText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    lineHeight: 16,
  },
  errorText: {
    color: '#EF4444',
  },
});

export default Input;
