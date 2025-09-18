import { Platform, StyleSheet, TextStyle } from 'react-native';
import Colors from './Theme';

export type TextVariant =
  | 'display'
  | 'headline'
  | 'title'
  | 'subtitle'
  | 'body'
  | 'label'
  | 'button'
  | 'caption'
  | 'overline';

export type FontWeightName = 'regular' | 'medium' | 'semibold' | 'bold';

const systemFontFamily = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: 'System',
});

export const FontWeights: Record<FontWeightName, TextStyle['fontWeight']> = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

// px 기준. React Native는 dp 스케일이므로 그대로 사용
export const FontSizes = {
  display: 32,
  headline: 28,
  title: 24,
  subtitle: 20,
  body: 16,
  label: 14,
  button: 16,
  caption: 12,
  overline: 10,
} as const;

export const LineHeights = {
  display: 40,
  headline: 36,
  title: 32,
  subtitle: 28,
  body: 22,
  label: 20,
  button: 22,
  caption: 16,
  overline: 14,
} as const;

export const TypographyBase: TextStyle = {
  fontFamily: systemFontFamily,
  color: Colors.textPrimary,
};

export const textVariants = StyleSheet.create<Record<TextVariant, TextStyle>>({
  display: {
    ...TypographyBase,
    fontSize: FontSizes.display,
    lineHeight: LineHeights.display,
    fontWeight: FontWeights.bold,
  },
  headline: {
    ...TypographyBase,
    fontSize: FontSizes.headline,
    lineHeight: LineHeights.headline,
    fontWeight: FontWeights.semibold,
  },
  title: {
    ...TypographyBase,
    fontSize: FontSizes.title,
    lineHeight: LineHeights.title,
    fontWeight: FontWeights.semibold,
  },
  subtitle: {
    ...TypographyBase,
    fontSize: FontSizes.subtitle,
    lineHeight: LineHeights.subtitle,
    fontWeight: FontWeights.medium,
    color: Colors.textSecondary,
  },
  body: {
    ...TypographyBase,
    fontSize: FontSizes.body,
    lineHeight: LineHeights.body,
    fontWeight: FontWeights.regular,
  },
  label: {
    ...TypographyBase,
    fontSize: FontSizes.label,
    lineHeight: LineHeights.label,
    fontWeight: FontWeights.medium,
    color: Colors.textSecondary,
  },
  button: {
    ...TypographyBase,
    fontSize: FontSizes.button,
    lineHeight: LineHeights.button,
    fontWeight: FontWeights.semibold,
  },
  caption: {
    ...TypographyBase,
    fontSize: FontSizes.caption,
    lineHeight: LineHeights.caption,
    color: Colors.textTertiary,
  },
  overline: {
    ...TypographyBase,
    fontSize: FontSizes.overline,
    lineHeight: LineHeights.overline,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Colors.textTertiary,
  },
});

export const ColorsForText = {
  primary: Colors.textPrimary,
  secondary: Colors.textSecondary,
  tertiary: Colors.textTertiary,
  inverse: Colors.white,
  brand: Colors.primary,
  success: Colors.success,
  warning: Colors.warning,
  error: Colors.error,
} as const;

export type TextColorName = keyof typeof ColorsForText;
