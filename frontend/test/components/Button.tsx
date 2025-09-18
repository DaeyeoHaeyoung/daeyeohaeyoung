import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  View,
} from 'react-native';
import { ComponentColors } from '@/constants/Theme';

// Lucide 아이콘 타입 정의
type LucideIcon = React.ComponentType<{
  size?: number;
  color?: string;
  [key: string]: any;
}>;

interface ButtonProps {
  title: string;
  onPress: () => void;

  // 버튼 변형
  variant?:
    | 'primary'
    | 'secondary'
    | 'text'
    | 'destructive'
    | 'social'
    | 'kakao';

  // 크기
  size?: 'small' | 'medium' | 'large';

  // 아이콘
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  iconSize?: number;
  iconColor?: string;

  // 스타일링
  fullWidth?: boolean;
  disabled?: boolean;
  loading?: boolean;

  // 커스텀 스타일
  style?: ViewStyle;
  textStyle?: TextStyle;

  // 추가 속성
  testID?: string;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  icon: Icon,
  iconPosition = 'left',
  iconSize,
  iconColor,
  fullWidth = false,
  disabled = false,
  loading = false,
  style,
  textStyle,
  testID,
}: ButtonProps) {
  // 변형별 스타일 정의
  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          container: styles.primaryContainer,
          text: styles.primaryText,
          icon: ComponentColors.button.primaryText,
        };
      case 'secondary':
        return {
          container: styles.secondaryContainer,
          text: styles.secondaryText,
          icon: ComponentColors.button.secondaryText,
        };
      case 'text':
        return {
          container: styles.textContainer,
          text: styles.textText,
          icon: ComponentColors.button.primary,
        };
      case 'destructive':
        return {
          container: styles.destructiveContainer,
          text: styles.destructiveText,
          icon: '#FFFFFF',
        };
      case 'social':
        return {
          container: styles.socialContainer,
          text: styles.socialText,
          icon: '#333333',
        };
      case 'kakao':
        return {
          container: styles.kakaoContainer,
          text: styles.kakaoText,
          icon: '#3C1E1E',
        };
      default:
        return {
          container: styles.primaryContainer,
          text: styles.primaryText,
          icon: ComponentColors.button.primaryText,
        };
    }
  };

  // 크기별 스타일 정의
  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          container: styles.smallContainer,
          text: styles.smallText,
          iconSize: 14,
        };
      case 'medium':
        return {
          container: styles.mediumContainer,
          text: styles.mediumText,
          iconSize: 16,
        };
      case 'large':
        return {
          container: styles.largeContainer,
          text: styles.largeText,
          iconSize: 20,
        };
      default:
        return {
          container: styles.mediumContainer,
          text: styles.mediumText,
          iconSize: 16,
        };
    }
  };

  const variantStyles = getVariantStyles();
  const sizeStyles = getSizeStyles();

  const finalIconSize = iconSize || sizeStyles.iconSize;
  const finalIconColor = iconColor || variantStyles.icon;

  const containerStyle = [
    styles.baseContainer,
    variantStyles.container,
    sizeStyles.container,
    fullWidth && styles.fullWidth,
    disabled && styles.disabledContainer,
    style,
  ];

  const finalTextStyle = [
    styles.baseText,
    variantStyles.text,
    sizeStyles.text,
    disabled && styles.disabledText,
    textStyle,
  ];

  const handlePress = () => {
    if (!disabled && !loading) {
      onPress();
    }
  };

  const renderContent = () => {
    if (loading) {
      return <Text style={finalTextStyle}>로딩 중...</Text>;
    }

    if (!Icon) {
      return <Text style={finalTextStyle}>{title}</Text>;
    }

    const iconElement = <Icon size={finalIconSize} color={finalIconColor} />;

    const textElement = (
      <Text style={[finalTextStyle, Icon && styles.textWithIcon]}>{title}</Text>
    );

    if (iconPosition === 'right') {
      return (
        <>
          {textElement}
          {iconElement}
        </>
      );
    } else {
      return (
        <>
          {iconElement}
          {textElement}
        </>
      );
    }
  };

  return (
    <TouchableOpacity
      style={containerStyle}
      onPress={handlePress}
      disabled={disabled || loading}
      activeOpacity={disabled ? 1 : 0.7}
      testID={testID}
    >
      <View style={styles.contentContainer}>{renderContent()}</View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  // 기본 스타일
  baseContainer: {
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  baseText: {
    fontWeight: '600',
    textAlign: 'center',
  },
  contentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWithIcon: {
    marginHorizontal: 6,
  },
  fullWidth: {
    width: '100%',
  },

  // 변형별 스타일
  primaryContainer: {
    backgroundColor: ComponentColors.button.primary,
    shadowColor: ComponentColors.button.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  primaryText: {
    color: ComponentColors.button.primaryText,
  },

  secondaryContainer: {
    backgroundColor: ComponentColors.button.secondary,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  secondaryText: {
    color: ComponentColors.button.secondaryText,
  },

  textContainer: {
    backgroundColor: 'transparent',
  },
  textText: {
    color: ComponentColors.button.primary,
    textDecorationLine: 'underline',
  },

  destructiveContainer: {
    backgroundColor: '#EF4444',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  destructiveText: {
    color: '#FFFFFF',
  },

  socialContainer: {
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  socialText: {
    color: '#333333',
  },

  kakaoContainer: {
    backgroundColor: '#FEE500',
    borderWidth: 1,
    borderColor: '#FEE500',
  },
  kakaoText: {
    color: '#3C1E1E',
    fontWeight: '600',
  },

  // 크기별 스타일
  smallContainer: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  smallText: {
    fontSize: 12,
  },

  mediumContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
  },
  mediumText: {
    fontSize: 14,
  },

  largeContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
  },
  largeText: {
    fontSize: 16,
  },

  // 비활성화 상태
  disabledContainer: {
    opacity: 0.5,
    shadowOpacity: 0,
    elevation: 0,
  },
  disabledText: {
    opacity: 0.5,
  },
});
