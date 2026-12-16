import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Palette, radius, size, space, useTheme } from '../../theme';
import { AppText } from './AppText';
import { Icon, IconName } from './Icon';
import { Pressable } from './Pressable';

type Variant = 'primary' | 'secondary' | 'danger';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  compact?: boolean;
  testID?: string;
};

const LOOK: Record<Variant, { fill: keyof Palette; text: keyof Palette; border?: keyof Palette }> = {
  primary: { fill: 'accent', text: 'onAccent' },
  secondary: { fill: 'surface', text: 'fg', border: 'line' },
  danger: { fill: 'dangerSoft', text: 'danger' },
};

export function Button({ label, onPress, variant = 'primary', icon, loading, disabled, compact, testID }: Props) {
  const { colors } = useTheme();
  const look = LOOK[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={[
        styles.base,
        compact && styles.compact,
        {
          backgroundColor: colors[look.fill],
          borderColor: look.border ? colors[look.border] : colors[look.fill],
        },
        disabled && !loading && styles.disabled,
      ]}>
      {loading ? (
        <ActivityIndicator color={colors[look.text]} />
      ) : (
        <View style={styles.row}>
          {icon && <Icon name={icon} tone={look.text} size={size.iconSmall} />}
          <AppText variant="label" tone={look.text} style={styles.label}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: size.control,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth * 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
  compact: { minHeight: 44, flex: 1 },
  disabled: { opacity: 0.45 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  label: { fontSize: 16 },
});
