import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Palette, radius, space, useTheme } from '../../theme';
import { AppText } from './AppText';
import { Pressable } from './Pressable';

type Tone = 'accent' | 'light';

const LOOK: Record<Tone, { fill: keyof Palette; text: keyof Palette }> = {
  accent: { fill: 'accent', text: 'onAccent' },
  light: { fill: 'surface', text: 'brand' },
};

type Props = {
  label: string;
  onPress?: () => void;
  tone?: Tone;
  block?: boolean;
  accessibilityLabel?: string;
  testID?: string;
};

export function PillButton({ label, onPress, tone = 'accent', block, accessibilityLabel, testID }: Props) {
  const { colors } = useTheme();
  const look = LOOK[tone];
  const style = [styles.pill, block && styles.block, { backgroundColor: colors[look.fill] }];
  const text = (
    <AppText variant="label" tone={look.text}>
      {label}
    </AppText>
  );
  if (!onPress) {
    return (
      <View style={style} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {text}
      </View>
    );
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      hitSlop={6}
      style={style}>
      {text}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: { paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: radius.pill, alignItems: 'center' },
  block: { alignSelf: 'stretch' },
});
