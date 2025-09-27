import React from 'react';
import {
  Text as RNText,
  TextProps as RNTextProps,
  TextStyle,
  StyleProp,
} from 'react-native';
import {
  ColorsForText,
  TextColorName,
  TextVariant,
  textVariants,
  FontWeights,
  FontWeightName,
} from '../constants/Typography';

export type AppTextProps = Omit<RNTextProps, 'style'> & {
  variant?: TextVariant;
  color?: TextColorName;
  weight?: FontWeightName;
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
  muted?: boolean;
  style?: StyleProp<TextStyle>;
};

export const AppText: React.FC<AppTextProps> = ({
  children,
  variant = 'body',
  color = 'primary',
  weight,
  align,
  muted,
  style,
  ...rest
}) => {
  const colorValue = ColorsForText[color];
  const weightStyle: TextStyle | undefined = weight
    ? { fontWeight: FontWeights[weight] }
    : undefined;
  const alignStyle: TextStyle | undefined = align
    ? { textAlign: align }
    : undefined;
  const mutedStyle: TextStyle | undefined = muted
    ? { opacity: 0.7 }
    : undefined;

  return (
    <RNText
      {...rest}
      style={[
        textVariants[variant],
        { color: colorValue },
        weightStyle,
        alignStyle,
        mutedStyle,
        style,
      ]}
      // @ts-ignore - includeFontPadding is Android-specific
      includeFontPadding={false}
    >
      {children}
    </RNText>
  );
};

export default AppText;
