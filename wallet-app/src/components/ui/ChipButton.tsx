import React from 'react';
import { StyleSheet } from 'react-native';
import { radius, size, space, useTheme } from '../../theme';
import { AppText } from './AppText';
import { Icon, IconName } from './Icon';
import { Pressable } from './Pressable';

type Props = {
  label: string;
  icon: IconName;
  onPress: () => void;
  accessibilityLabel?: string;
  testID?: string;
};

export function ChipButton({ label, icon, onPress, accessibilityLabel, testID }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      hitSlop={space.sm}
      style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <Icon name={icon} tone="accentStrong" size={size.iconSmall} />
      <AppText variant="captionStrong">{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
});
