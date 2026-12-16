import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { AppText, Pressable } from '../../../components/ui';
import { radius, space, useTheme } from '../../../theme';

type Props<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  inset?: number;
};

export function PeriodChips<T extends string>({ options, value, onChange, inset = 0 }: Props<T>) {
  const { colors } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      contentContainerStyle={[styles.row, { paddingHorizontal: inset }]}>
      {options.map(option => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            testID={`period-${option.value}`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[
              styles.chip,
              selected
                ? { backgroundColor: colors.brand, borderColor: colors.brand }
                : { backgroundColor: colors.surface, borderColor: colors.line },
            ]}>
            <AppText variant="captionStrong" tone={selected ? 'bg' : 'fg'}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: space.sm },
  chip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.sm - 1 },
});
