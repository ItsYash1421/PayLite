import React, { useState } from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { fontFamily, radius, size, space, useTheme } from '../../theme';
import { AppText } from './AppText';

type Props = TextInputProps & {
  label: string;
  error?: string | null;
  ref?: React.Ref<React.ComponentRef<typeof TextInput>>;
};

export function Input({ label, error, style, onFocus, onBlur, ref, ...rest }: Props) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? colors.danger : focused ? colors.accent : colors.line;
  return (
    <View style={styles.group}>
      <AppText variant="captionStrong">{label}</AppText>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        placeholderTextColor={colors.fgMuted}
        selectionColor={colors.accent}
        onFocus={event => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={event => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[styles.field, { backgroundColor: colors.surface, borderColor, color: colors.fg }, style]}
        {...rest}
      />
      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.xs + 2 },
  field: {
    minHeight: size.control,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: space.md + 2,
    fontFamily: fontFamily.regular,
    fontSize: 15,
  },
});
