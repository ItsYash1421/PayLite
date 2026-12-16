import React from 'react';
import { StyleSheet, Text, TextProps } from 'react-native';
import { Palette, type as typeScale, TypeVariant, useTheme } from '../../theme';

type Props = TextProps & {
  variant?: TypeVariant;
  tone?: keyof Palette;
  align?: 'left' | 'center' | 'right';
};

export function AppText({ variant = 'body', tone = 'fg', align, style, ...rest }: Props) {
  const { colors } = useTheme();
  return (
    <Text
      allowFontScaling
      maxFontSizeMultiplier={1.4}
      style={[styles.base, typeScale[variant], { color: colors[tone] }, align && { textAlign: align }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  base: { includeFontPadding: false },
});
